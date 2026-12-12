/**
 * src/app/api/admin/users/route.ts
 *
 * Admin-only user management:
 *   POST  — create a new user (with bcryptjs hashed password)
 *   PATCH — toggle is_active OR reset password
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import type { ResultSetHeader } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const CreateUserSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name.").max(120),
  email: z.string().trim().email("Please enter a valid email.").max(255),
  role: z.enum(["student", "teacher", "admin"]),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

const PatchUserSchema = z.object({
  id: z.coerce.number().int().positive(),
  is_active: z.boolean().optional(),
  new_password: z.string().min(6).max(100).optional(),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireApiSession(["admin"]);
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid user details." },
      { status: 400 }
    );
  }

  const { name, email, role, password } = parsed.data;

  try {
    const hash = await bcrypt.hash(password, 10);
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, role, password_hash, is_demo, is_active)
       VALUES (?, ?, ?, ?, 0, 1)`,
      [name, email, role, hash]
    );
    return NextResponse.json({ ok: true, id: res.insertId }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("Duplicate")) {
      return NextResponse.json(
        { ok: false, error: "An account with that email already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Could not create user." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireApiSession(["admin"]);
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const parsed = PatchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid update." },
      { status: 400 }
    );
  }

  const { id, is_active, new_password } = parsed.data;

  try {
    if (typeof is_active === "boolean") {
      await pool.execute(`UPDATE users SET is_active = ? WHERE id = ?`, [
        is_active ? 1 : 0,
        id,
      ]);
    }
    if (new_password) {
      const hash = await bcrypt.hash(new_password, 10);
      await pool.execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [
        hash,
        id,
      ]);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not update user." },
      { status: 500 }
    );
  }
}
