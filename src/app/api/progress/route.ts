/**
 * src/app/api/progress/route.ts
 *
 * GET  /api/progress — returns class overview, per-student summaries,
 *                      mode breakdown, and recent progress rows
 * POST /api/progress — inserts a student's learning/quiz progress
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ProgressSchema = z.object({
  student_id: z.coerce.number().int().positive().nullable().optional(),
  lesson_id: z.coerce.number().int().positive(),
  mode: z.enum([
    "easy_read",
    "listen",
    "visual",
    "quiz",
    "teacher_plan",
    "iep_draft",
  ]),
  score: z.number().int().min(0).max(100).nullable().optional(),
  hints_used: z.coerce.number().int().min(0).default(0),
});

const MODE_LABELS: Record<string, string> = {
  easy_read: "Easy Read",
  listen: "Listen",
  visual: "Pictures & Steps",
  quiz: "Practice Quiz",
  teacher_plan: "Teacher Plan",
  iep_draft: "IEP",
};

export async function GET() {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const [students] = await pool.execute<RowDataPacket[]>(
      `SELECT id, pseudonym FROM students ORDER BY id ASC`
    );

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.id, p.student_id, s.pseudonym, p.lesson_id,
              COALESCE(l.title, CONCAT('Lesson #', p.lesson_id)) AS lesson_title,
              p.mode, p.score, p.hints_used, p.created_at
       FROM progress p
       JOIN students s ON p.student_id = s.id
       LEFT JOIN lessons l ON p.lesson_id = l.id
       ORDER BY p.created_at DESC, p.id DESC`
    );

    const totalSessions = rows.length;
    const scoredRows = rows.filter((r) => r.score !== null && r.score !== undefined);
    const avgScore =
      scoredRows.length > 0
        ? Math.round(
            scoredRows.reduce((sum, r) => sum + Number(r.score), 0) /
              scoredRows.length
          )
        : 0;
    const totalHints = rows.reduce((sum, r) => sum + Number(r.hints_used ?? 0), 0);

    // Distinct lessons practiced
    const uniqueLessons = new Set(rows.map((r) => Number(r.lesson_id))).size;

    // Mode breakdown
    const modeCounts: Record<string, number> = {
      easy_read: 0,
      listen: 0,
      visual: 0,
      quiz: 0,
    };
    for (const r of rows) {
      const m = String(r.mode);
      if (m in modeCounts) {
        modeCounts[m] += 1;
      }
    }

    // Per-student summary with encouraging message
    const perStudent = students.map((st) => {
      const stId = Number(st.id);
      const stRows = rows.filter((r) => Number(r.student_id) === stId);
      const stScored = stRows.filter((r) => r.score !== null && r.score !== undefined);
      const stAvg =
        stScored.length > 0
          ? Math.round(
              stScored.reduce((sum, r) => sum + Number(r.score), 0) /
                stScored.length
            )
          : null;
      const stHints = stRows.reduce((sum, r) => sum + Number(r.hints_used ?? 0), 0);

      // Most used mode for this student
      const stModeMap: Record<string, number> = {};
      for (const r of stRows) {
        const m = String(r.mode);
        stModeMap[m] = (stModeMap[m] ?? 0) + 1;
      }
      let topMode = "easy_read";
      let topCount = 0;
      for (const [m, c] of Object.entries(stModeMap)) {
        if (c > topCount) {
          topMode = m;
          topCount = c;
        }
      }

      const stepsUnderstood = stAvg !== null ? Math.max(1, Math.round((stAvg / 100) * 4)) : null;
      const encouragingNote =
        stRows.length === 0
          ? `${st.pseudonym} is ready to begin their first lesson.`
          : stepsUnderstood !== null
            ? `${st.pseudonym} understood ${stepsUnderstood} of 4 steps recently. ${MODE_LABELS[topMode] ?? "Practice"} helped most.`
            : `${st.pseudonym} explored ${stRows.length} learning ${stRows.length === 1 ? "session" : "sessions"}. ${MODE_LABELS[topMode] ?? "Easy Read"} helped most.`;

      return {
        student_id: stId,
        pseudonym: String(st.pseudonym),
        sessions: stRows.length,
        avg_score: stAvg,
        hints_used: stHints,
        top_mode: MODE_LABELS[topMode] ?? topMode,
        encouraging_note: encouragingNote,
      };
    });

    return NextResponse.json({
      ok: true,
      overview: {
        lessons_practiced: uniqueLessons,
        total_sessions: totalSessions,
        avg_understood_pct: avgScore,
        hints_used: totalHints,
      },
      mode_breakdown: Object.entries(modeCounts).map(([mode, count]) => ({
        mode,
        label: MODE_LABELS[mode] ?? mode,
        count,
      })),
      per_student: perStudent,
      sessions: rows.map((r) => ({
        id: Number(r.id),
        student_id: Number(r.student_id),
        pseudonym: String(r.pseudonym),
        lesson_id: Number(r.lesson_id),
        lesson_title: String(r.lesson_title),
        mode: String(r.mode),
        mode_label: MODE_LABELS[String(r.mode)] ?? String(r.mode),
        score: r.score !== null ? Number(r.score) : null,
        hints_used: Number(r.hints_used ?? 0),
        created_at: r.created_at,
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[GET /api/progress]", message);
    return NextResponse.json(
      { ok: false, error: "Could not load progress data right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireApiSession([
    "student",
    "teacher",
    "admin",
  ]);
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read progress data." },
      { status: 400 }
    );
  }

  const parsed = ProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid progress data." },
      { status: 400 }
    );
  }

  const { student_id, lesson_id, mode, score = null, hints_used } = parsed.data;

  try {
    // Students can only record progress for their own studentId
    let studentId =
      session.role === "student"
        ? (session.studentId ?? null)
        : (student_id ?? null);
    if (!studentId) {
      const [studentRows] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM students ORDER BY id ASC LIMIT 1`
      );

      if (studentRows.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: "Demo student not found. Please visit /api/setup first.",
          },
          { status: 500 }
        );
      }

      studentId = Number(studentRows[0].id);
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO progress (student_id, lesson_id, mode, score, hints_used)
       VALUES (?, ?, ?, ?, ?)`,
      [studentId, lesson_id, mode, score, hints_used]
    );

    return NextResponse.json(
      { ok: true, id: result.insertId },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/progress]", message);
    return NextResponse.json(
      { ok: false, error: "Could not save progress right now." },
      { status: 500 }
    );
  }
}
