/**
 * src/app/api/snap/route.ts
 *
 * POST /api/snap
 * Accessible to student, teacher, and admin.
 * Saves a Snap & Learn lesson to MySQL and generates ONLY the AI parts
 * needed for the user's selected outputs.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import { askJSON } from "@/lib/ollama";
import { getSystemPrompt } from "@/lib/prompts";
import { matchGlossaryTerms, formatGlossaryPromptBlock } from "@/lib/glossary";
import {
  SimplifyOutputSchema,
  VisualQuizOutputSchema,
  type SimplifyOutput,
  type VisualQuizOutput,
} from "@/lib/schemas";

export const dynamic = "force-dynamic";

const SnapSchema = z.object({
  title: z.string().trim().min(1, "Please enter a lesson title.").max(255),
  original_text: z
    .string()
    .trim()
    .min(10, "Please provide at least a short paragraph of text (10+ characters)."),
  outputs: z.object({
    read: z.boolean().default(true),
    listen: z.boolean().default(false),
    see: z.boolean().default(false),
    practice: z.boolean().default(false),
    nepali: z.boolean().default(false),
  }),
});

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
      { ok: false, error: "Could not read your Snap & Learn request." },
      { status: 400 }
    );
  }

  const parsed = SnapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Please check your lesson text and title.",
      },
      { status: 400 }
    );
  }

  const { title, original_text, outputs } = parsed.data;
  const language = outputs.nepali ? "ne" : "en";
  const sourceText = original_text.slice(0, 3000);

  try {
    // Resolve class_id and teacher_id
    const [classRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, teacher_id FROM classes ORDER BY id ASC LIMIT 1`
    );
    if (classRows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No class found in database. Please run setup first." },
        { status: 500 }
      );
    }
    const classId = Number(classRows[0].id);
    const teacherId =
      session.role === "teacher" || session.role === "admin"
        ? session.userId
        : Number(classRows[0].teacher_id);

    const [ins] = await pool.execute<ResultSetHeader>(
      `INSERT INTO lessons
         (class_id, teacher_id, title, subject, grade, source_type, original_text, language)
       VALUES (?, ?, ?, 'Snap & Learn', 'Grade 5', 'photo', ?, ?)`,
      [classId, teacherId, title, original_text, language]
    );
    const lessonId = ins.insertId;

    const needSimplify = outputs.read || outputs.listen || outputs.nepali;
    const needVisualQuiz = outputs.see || outputs.practice;
    const userPrompt = `Lesson Title: ${title}\n\nLesson Text:\n${sourceText}`;
    const glossaryBlock =
      language === "ne"
        ? formatGlossaryPromptBlock(matchGlossaryTerms(sourceText))
        : "";

    if (needSimplify) {
      try {
        const res = await askJSON(
          getSystemPrompt("simplify", language, glossaryBlock),
          userPrompt
        );
        const valid = SimplifyOutputSchema.safeParse(res.data);
        if (valid.success) {
          const d: SimplifyOutput = valid.data;
          await pool.execute(
            `INSERT INTO materials (lesson_id, type, content) VALUES (?, 'easy_read', ?)
             ON DUPLICATE KEY UPDATE content = VALUES(content)`,
            [
              lessonId,
              JSON.stringify({
                summary: d.summary,
                key_words: d.key_words,
                easy_read: d.easy_read,
                language,
                approved: false,
              }),
            ]
          );
          await pool.execute(
            `INSERT INTO materials (lesson_id, type, content) VALUES (?, 'listen', ?)
             ON DUPLICATE KEY UPDATE content = VALUES(content)`,
            [
              lessonId,
              JSON.stringify({
                listen_script: d.listen_script,
                language,
                approved: false,
              }),
            ]
          );
        }
      } catch (aiErr) {
        console.warn("[POST /api/snap] simplify failed, continuing:", aiErr);
      }
    }

    if (needVisualQuiz) {
      try {
        const res = await askJSON(
          getSystemPrompt("visual_quiz", language, glossaryBlock),
          userPrompt
        );
        const valid = VisualQuizOutputSchema.safeParse(res.data);
        if (valid.success) {
          const d: VisualQuizOutput = valid.data;
          await pool.execute(
            `INSERT INTO materials (lesson_id, type, content) VALUES (?, 'visual', ?)
             ON DUPLICATE KEY UPDATE content = VALUES(content)`,
            [lessonId, JSON.stringify({ visual_steps: d.visual_steps })]
          );
          await pool.execute(
            `INSERT INTO materials (lesson_id, type, content) VALUES (?, 'quiz', ?)
             ON DUPLICATE KEY UPDATE content = VALUES(content)`,
            [lessonId, JSON.stringify({ quiz: d.quiz, grounding_warning: null })]
          );
        }
      } catch (aiErr) {
        console.warn("[POST /api/snap] visual_quiz failed, continuing:", aiErr);
      }
    }

    return NextResponse.json({ ok: true, id: lessonId }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[POST /api/snap]", msg);
    return NextResponse.json(
      {
        ok: false,
        error:
          "Could not process your lesson right now. Make sure Ollama and MySQL are running.",
      },
      { status: 500 }
    );
  }
}
