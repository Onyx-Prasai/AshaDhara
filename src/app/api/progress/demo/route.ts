/**
 * src/app/api/progress/demo/route.ts
 *
 * POST /api/progress/demo
 * Seeds 5 days of realistic demo progress for the 3 demo students
 * (Aarav, Sita, Ramesh) so presenters can demonstrate the Progress page
 * and Dashboard without waiting for real classroom sessions.
 */

import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Ensure we have at least 1 lesson to link progress to
    const [lessonRows] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM lessons ORDER BY id ASC LIMIT 1`
    );

    let lessonId: number;
    if (lessonRows.length > 0) {
      lessonId = Number(lessonRows[0].id);
    } else {
      const [teacherRows] = await conn.execute<RowDataPacket[]>(
        `SELECT id FROM users ORDER BY id ASC LIMIT 1`
      );
      const [classRows] = await conn.execute<RowDataPacket[]>(
        `SELECT id FROM classes ORDER BY id ASC LIMIT 1`
      );
      if (teacherRows.length === 0 || classRows.length === 0) {
        await conn.rollback();
        return NextResponse.json(
          { ok: false, error: "Please visit /api/setup first to seed the demo teacher and class." },
          { status: 400 }
        );
      }

      const [insLesson] = await conn.execute<ResultSetHeader>(
        `INSERT INTO lessons (class_id, teacher_id, title, subject, grade, source_type, original_text, language)
         VALUES (?, ?, 'The Water Cycle (Demo)', 'Science', 'Grade 5', 'paste',
                 'Water evaporates from oceans and rivers when heated by the sun. It cools to form clouds and falls back as rain.', 'en')`,
        [Number(classRows[0].id), Number(teacherRows[0].id)]
      );
      lessonId = insLesson.insertId;
    }

    // 2. Load up to 3 students (Aarav, Sita, Ramesh)
    const [studentRows] = await conn.execute<RowDataPacket[]>(
      `SELECT id, pseudonym FROM students ORDER BY id ASC LIMIT 3`
    );
    if (studentRows.length === 0) {
      await conn.rollback();
      return NextResponse.json(
        { ok: false, error: "No students found. Please visit /api/setup first." },
        { status: 400 }
      );
    }

    // 3. Insert 5 days of demo sessions per student
    const patterns: Array<{ mode: "easy_read" | "listen" | "visual" | "quiz"; scores: number[]; hints: number[] }> = [
      { mode: "visual", scores: [75, 75, 100, 75, 100], hints: [2, 1, 1, 1, 0] },
      { mode: "listen", scores: [50, 75, 75, 100, 100], hints: [2, 2, 1, 0, 0] },
      { mode: "easy_read", scores: [75, 100, 75, 100, 100], hints: [1, 1, 0, 1, 0] },
    ];

    let inserted = 0;
    for (let sIdx = 0; sIdx < studentRows.length; sIdx++) {
      const studentId = Number(studentRows[sIdx].id);
      const pattern = patterns[sIdx % patterns.length];

      for (let dayOffset = 4; dayOffset >= 0; dayOffset--) {
        const score = pattern.scores[4 - dayOffset];
        const hints = pattern.hints[4 - dayOffset];

        // Preferred learning mode session
        await conn.execute(
          `INSERT INTO progress (student_id, lesson_id, mode, score, hints_used, created_at)
           VALUES (?, ?, ?, NULL, 0, DATE_SUB(NOW(), INTERVAL ? DAY))`,
          [studentId, lessonId, pattern.mode, dayOffset]
        );

        // Practice quiz session
        await conn.execute(
          `INSERT INTO progress (student_id, lesson_id, mode, score, hints_used, created_at)
           VALUES (?, ?, 'quiz', ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY))`,
          [studentId, lessonId, score, hints, dayOffset]
        );
        inserted += 2;
      }
    }

    await conn.commit();
    return NextResponse.json({
      ok: true,
      inserted,
      message: `Added ${inserted} demo learning sessions across 5 days.`,
    });
  } catch (err: unknown) {
    await conn.rollback();
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/progress/demo]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not seed demo progress right now." },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
