/**
 * src/app/api/students/[id]/route.ts
 *
 * GET    /api/students/[id] — get a single student profile
 * PATCH  /api/students/[id] — update student supports & preferences
 * DELETE /api/students/[id] — permanently remove student & their progress
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import { LEARNING_SUPPORTS } from "@/lib/studentSupports";

export const dynamic = "force-dynamic";

const supportKeys = LEARNING_SUPPORTS.map((s) => s.key) as [string, ...string[]];

const UpdateStudentSchema = z.object({
  pseudonym: z
    .string()
    .trim()
    .min(1, "Please enter a pseudonym or first name only.")
    .max(80),
  grade: z
    .string()
    .trim()
    .min(1, "Please enter a class or grade.")
    .max(60),
  needs: z.array(z.enum(supportKeys)).default([]),
  strengths: z.string().trim().max(500).optional().default(""),
  current_challenge: z.string().trim().max(500).optional().default(""),
  preferred_mode: z.enum(["read", "listen", "see", "practice"]).default("read"),
  teacher_notes: z.string().trim().max(1000).optional().default(""),
});

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  if (val !== null && val !== undefined) return val as T;
  return fallback;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const studentId = Number(id);
  if (!Number.isInteger(studentId) || studentId <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid student ID." }, { status: 400 });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT s.id, s.class_id, c.name AS class_name, s.pseudonym,
              s.needs, s.preferences, s.created_at
       FROM students s
       LEFT JOIN classes c ON s.class_id = c.id
       WHERE s.id = ?
       LIMIT 1`,
      [studentId]
    );

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Student not found." }, { status: 404 });
    }

    const r = rows[0];
    return NextResponse.json({
      ok: true,
      student: {
        id: r.id,
        class_id: r.class_id,
        class_name: r.class_name ?? "Grade 5 Science",
        pseudonym: r.pseudonym,
        needs: parseJsonField(r.needs, []),
        preferences: parseJsonField(r.preferences, {}),
        created_at: r.created_at,
      },
    });
  } catch (err: unknown) {
    console.error(`[GET /api/students/${id}]`, err);
    return NextResponse.json({ ok: false, error: "Could not load student." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const studentId = Number(id);
  if (!Number.isInteger(studentId) || studentId <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid student ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Could not read your request." }, { status: 400 });
  }

  const parsed = UpdateStudentSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? "form");
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return NextResponse.json(
      { ok: false, error: "Please check the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  const {
    pseudonym,
    grade,
    needs,
    strengths,
    current_challenge,
    preferred_mode,
    teacher_notes,
  } = parsed.data;

  try {
    const preferences = {
      grade,
      strengths,
      current_challenge,
      preferred_mode,
      teacher_notes,
    };

    await pool.execute(
      `UPDATE students
       SET pseudonym = ?, needs = ?, preferences = ?
       WHERE id = ?`,
      [pseudonym, JSON.stringify(needs), JSON.stringify(preferences), studentId]
    );

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error(`[PATCH /api/students/${id}]`, err);
    return NextResponse.json({ ok: false, error: "Could not update student." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const studentId = Number(id);
  if (!Number.isInteger(studentId) || studentId <= 0) {
    return NextResponse.json({ ok: false, error: "Invalid student ID." }, { status: 400 });
  }

  try {
    await pool.execute(`DELETE FROM students WHERE id = ?`, [studentId]);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error(`[DELETE /api/students/${id}]`, err);
    return NextResponse.json({ ok: false, error: "Could not delete student." }, { status: 500 });
  }
}
