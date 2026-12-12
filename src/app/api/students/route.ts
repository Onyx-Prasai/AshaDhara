/**
 * src/app/api/students/route.ts
 *
 * GET  /api/students — list all students with their supports & preferences
 * POST /api/students — create a new student (pseudonym only, no diagnosis)
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import { LEARNING_SUPPORTS } from "@/lib/studentSupports";

export const dynamic = "force-dynamic";

const supportKeys = LEARNING_SUPPORTS.map((s) => s.key) as [string, ...string[]];

const StudentSchema = z.object({
  pseudonym: z
    .string()
    .trim()
    .min(1, "Please enter a pseudonym or first name only.")
    .max(80, "Pseudonym must be 80 characters or fewer."),
  grade: z
    .string()
    .trim()
    .min(1, "Please enter a class or grade (for example, Grade 5).")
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

export async function GET() {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT s.id, s.class_id, c.name AS class_name, s.pseudonym,
              s.needs, s.preferences, s.created_at
       FROM students s
       LEFT JOIN classes c ON s.class_id = c.id
       ORDER BY s.id ASC`
    );

    const students = rows.map((r) => ({
      id: r.id,
      class_id: r.class_id,
      class_name: r.class_name ?? "Grade 5 Science",
      pseudonym: r.pseudonym,
      needs: parseJsonField(r.needs, []),
      preferences: parseJsonField(r.preferences, {}),
      created_at: r.created_at,
    }));

    return NextResponse.json({ ok: true, students });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[GET /api/students]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not load students right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read your request." },
      { status: 400 }
    );
  }

  const parsed = StudentSchema.safeParse(body);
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
    const [classRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM classes ORDER BY id ASC LIMIT 1`
    );
    if (classRows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No class found. Please visit /api/setup first." },
        { status: 500 }
      );
    }
    const classId = Number(classRows[0].id);

    const preferences = {
      grade,
      strengths,
      current_challenge,
      preferred_mode,
      teacher_notes,
    };

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO students (class_id, pseudonym, needs, preferences)
       VALUES (?, ?, ?, ?)`,
      [classId, pseudonym, JSON.stringify(needs), JSON.stringify(preferences)]
    );

    return NextResponse.json({ ok: true, id: result.insertId }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/students]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not save student profile right now." },
      { status: 500 }
    );
  }
}
