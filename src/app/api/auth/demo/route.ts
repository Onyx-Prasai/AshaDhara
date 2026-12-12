/**
 * src/app/api/auth/demo/route.ts
 *
 * POST /api/auth/demo
 * Signs in as one of the 3 demo roles ("student", "teacher", "admin")
 * when explicitly clicked by the user on /login.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import {
  signSessionToken,
  attachSessionCookie,
  type SessionUser,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const DemoSchema = z.object({
  role: z.enum(["student", "teacher", "admin"]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const parsed = DemoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid demo role." }, { status: 400 });
  }

  const { role } = parsed.data;

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, name, email, role, is_active
       FROM users
       WHERE role = ? AND is_demo = 1 AND is_active = 1
       ORDER BY id ASC
       LIMIT 1`,
      [role]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `No active demo ${role} account found. Please run "npm run seed" first.`,
        },
        { status: 404 }
      );
    }

    const user = rows[0];
    let studentId: number | null = null;
    if (role === "student") {
      const [stRows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM students ORDER BY id ASC LIMIT 1`
      );
      if (stRows.length > 0) studentId = Number(stRows[0].id);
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
    console.error("[POST /api/auth/demo]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not start demo session right now." },
      { status: 500 }
    );
  }
}
