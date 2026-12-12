/**
 * src/app/api/auth/login/route.ts
 *
 * POST /api/auth/login
 * Validates role, email, and password with Zod + bcryptjs,
 * applies per-IP rate limiting, and sets signed httpOnly cookie.
 * Never logs passwords and never reveals which field was wrong.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { checkLoginRateLimit } from "@/lib/rateLimit";
import {
  signSessionToken,
  attachSessionCookie,
  type SessionUser,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const LoginSchema = z.object({
  role: z.enum(["student", "teacher", "admin"]),
  email: z.string().trim().min(1, "Please enter your email or username.").max(255),
  password: z.string().min(1, "Please enter your password.").max(200),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";

  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many sign-in attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read your sign-in details." },
      { status: 400 }
    );
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please fill in your role, email, and password to sign in.",
      },
      { status: 400 }
    );
  }

  const { role, email, password } = parsed.data;
  const genericError =
    "The email, password, or role did not match. Please check and try again.";

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, name, email, role, password_hash, is_active
       FROM users
       WHERE LOWER(email) = LOWER(?) AND role = ?
       LIMIT 1`,
      [email, role]
    );

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: genericError }, { status: 401 });
    }

    const user = rows[0];
    if (Number(user.is_active ?? 1) === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "This account has been disabled by an administrator.",
        },
        { status: 403 }
      );
    }

    const hash = String(user.password_hash ?? "");
    const validPassword = hash ? await bcrypt.compare(password, hash) : false;
    if (!validPassword) {
      return NextResponse.json({ ok: false, error: genericError }, { status: 401 });
    }

    let studentId: number | null = null;
    if (role === "student") {
      const prefix = String(user.email).split("@")[0].toLowerCase();
      const [stRows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM students WHERE LOWER(pseudonym) = ? ORDER BY id ASC LIMIT 1`,
        [prefix]
      );
      if (stRows.length > 0) {
        studentId = Number(stRows[0].id);
      }
    }

    const sessionUser: SessionUser = {
      userId: Number(user.id),
      name: String(user.name),
      email: String(user.email),
      role,
      studentId,
    };

    const token = await signSessionToken(sessionUser);
    const res = NextResponse.json({ ok: true, user: sessionUser });
    attachSessionCookie(res, token);
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/auth/login]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not sign in right now. Make sure MySQL is running." },
      { status: 500 }
    );
  }
}
