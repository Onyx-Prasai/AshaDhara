/**
 * src/app/api/lessons/[id]/route.ts
 *
 * GET /api/lessons/[id]
 * Returns the lesson record and all saved materials from MySQL.
 */

import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface LessonRow extends RowDataPacket {
  id: number;
  class_id: number;
  teacher_id: number;
  title: string;
  subject: string;
  grade: string;
  source_type: "paste" | "pdf" | "photo";
  original_text: string;
  language: string;
  created_at: Date;
  updated_at: Date;
}

interface MaterialRow extends RowDataPacket {
  id: number;
  lesson_id: number;
  type: "easy_read" | "listen" | "visual" | "quiz" | "teacher_plan" | "iep_draft";
  content: unknown;
  generated_at: Date;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["student", "teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const lessonId = Number(id);

  if (!Number.isInteger(lessonId) || lessonId <= 0) {
    return NextResponse.json(
      { ok: false, error: "That lesson link does not look valid." },
      { status: 400 }
    );
  }

  try {
    const [lessonRows] = await pool.execute<LessonRow[]>(
      `SELECT id, class_id, teacher_id, title, subject, grade,
              source_type, original_text, language, created_at, updated_at
       FROM lessons
       WHERE id = ?
       LIMIT 1`,
      [lessonId]
    );

    if (lessonRows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "We could not find that lesson." },
        { status: 404 }
      );
    }

    const [materialRows] = await pool.execute<MaterialRow[]>(
      `SELECT id, lesson_id, type, content, generated_at
       FROM materials
       WHERE lesson_id = ?
       ORDER BY id ASC`,
      [lessonId]
    );

    const materials: Record<string, unknown> = {};
    for (const row of materialRows) {
      let parsedContent = row.content;
      if (typeof parsedContent === "string") {
        try {
          parsedContent = JSON.parse(parsedContent);
        } catch {
          // leave as-is if already string
        }
      }
      materials[row.type] = parsedContent;
    }

    return NextResponse.json({
      ok: true,
      lesson: lessonRows[0],
      materials,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[GET /api/lessons/${id}]`, message);
    return NextResponse.json(
      {
        ok: false,
        error: "We could not load this lesson right now. Please check that MySQL is running.",
      },
      { status: 500 }
    );
  }
}
