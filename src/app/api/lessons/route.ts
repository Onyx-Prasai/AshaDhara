/**
 * src/app/api/lessons/route.ts
 *
 * POST /api/lessons
 * ─────────────────
 * Validates and saves a new lesson to MySQL (`lessons` table)
 * for the demo teacher and their first class.
 *
 * Returns 201: { ok: true, id: number }
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export const dynamic = "force-dynamic";

const CreateLessonSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Please enter a lesson title.")
    .max(255, "Lesson title must be 255 characters or fewer."),
  subject: z
    .string()
    .trim()
    .min(1, "Please enter a subject (for example, Science).")
    .max(120, "Subject must be 120 characters or fewer."),
  grade: z
    .string()
    .trim()
    .min(1, "Please enter a grade (for example, Grade 5).")
    .max(20, "Grade must be 20 characters or fewer."),
  language: z.enum(["en", "ne"], {
    errorMap: () => ({ message: "Please choose English or Nepali." }),
  }),
  source_type: z.enum(["paste", "pdf", "photo"], {
    errorMap: () => ({
      message: "Please choose Paste text, Upload PDF, or Upload photo.",
    }),
  }),
  original_text: z
    .string()
    .trim()
    .min(10, "Please provide at least a short paragraph of lesson text (10+ characters)."),
});

export async function POST(request: Request) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "We could not read your request. Please try submitting the form again.",
      },
      { status: 400 }
    );
  }

  const parsed = CreateLessonSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        ok: false,
        error: "Please check the highlighted fields and try again.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const { title, subject, grade, language, source_type, original_text } =
    parsed.data;

  try {
    // Find the demo teacher (seeded by /api/setup)
    const [teacherRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM users WHERE is_demo = 1 ORDER BY id ASC LIMIT 1`
    );

    if (teacherRows.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Demo teacher account was not found. Please visit /api/setup first to set up the database.",
        },
        { status: 500 }
      );
    }

    const teacherId = Number(teacherRows[0].id);

    // Find the teacher's default class
    const [classRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM classes WHERE teacher_id = ? ORDER BY id ASC LIMIT 1`,
      [teacherId]
    );

    if (classRows.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No class was found for the demo teacher. Please visit /api/setup first.",
        },
        { status: 500 }
      );
    }

    const classId = Number(classRows[0].id);

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO lessons
         (class_id, teacher_id, title, subject, grade, source_type, original_text, language)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [classId, teacherId, title, subject, grade, source_type, original_text, language]
    );

    return NextResponse.json(
      { ok: true, id: result.insertId },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/lessons]", message);
    return NextResponse.json(
      {
        ok: false,
        error:
          "We could not save the lesson right now. Please make sure MySQL is running and try again.",
      },
      { status: 500 }
    );
  }
}
