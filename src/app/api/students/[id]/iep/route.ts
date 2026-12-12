/**
 * src/app/api/students/[id]/iep/route.ts
 *
 * GET   /api/students/[id]/iep — load student, current IEP + version history, and lessons list
 * POST  /api/students/[id]/iep — generate a new IEP draft with Ollama, validate, check safety, save
 * PATCH /api/students/[id]/iep — save teacher's inline edits to the current IEP
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import { askJSON } from "@/lib/ollama";
import {
  IepOutputSchema,
  getIepSystemPrompt,
  findForbiddenWordsInIep,
  type IepPlan,
  type IepStoredContent,
} from "@/lib/iep";
import { getSupportLabel, type StudentPreferences } from "@/lib/studentSupports";

export const dynamic = "force-dynamic";

const GenerateIepBodySchema = z.object({
  lesson_id: z.coerce.number().int().positive().nullable().optional(),
  goal_focus: z.string().trim().max(300).optional().default(""),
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
    const [studentRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, pseudonym, needs, preferences FROM students WHERE id = ? LIMIT 1`,
      [studentId]
    );
    if (studentRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Student not found." }, { status: 404 });
    }

    const s = studentRows[0];
    const student = {
      id: Number(s.id),
      pseudonym: String(s.pseudonym),
      needs: parseJsonField<string[]>(s.needs, []),
      preferences: parseJsonField<StudentPreferences>(s.preferences, {}),
    };

    const [iepRows] = await pool.execute<RowDataPacket[]>(
      `SELECT content, updated_at FROM ieps WHERE student_id = ? LIMIT 1`,
      [studentId]
    );

    let current: IepPlan | null = null;
    let history: IepStoredContent["history"] = [];
    if (iepRows.length > 0) {
      const stored = parseJsonField<Partial<IepStoredContent>>(iepRows[0].content, {});
      current = stored.current ?? null;
      history = Array.isArray(stored.history) ? stored.history : [];
    }

    const [lessonRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, title, subject, grade FROM lessons ORDER BY id DESC LIMIT 20`
    );

    return NextResponse.json({
      ok: true,
      student,
      current,
      history,
      lessons: lessonRows,
    });
  } catch (err: unknown) {
    console.error(`[GET /api/students/${id}/iep]`, err);
    return NextResponse.json(
      { ok: false, error: "Could not load IEP data right now." },
      { status: 500 }
    );
  }
}

export async function POST(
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

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsedBody = GenerateIepBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid IEP request options." },
      { status: 400 }
    );
  }
  const { lesson_id, goal_focus } = parsedBody.data;

  try {
    // 1. Load student
    const [studentRows] = await pool.execute<RowDataPacket[]>(
      `SELECT id, pseudonym, needs, preferences FROM students WHERE id = ? LIMIT 1`,
      [studentId]
    );
    if (studentRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Student not found." }, { status: 404 });
    }

    const s = studentRows[0];
    const needs = parseJsonField<string[]>(s.needs, []);
    const prefs = parseJsonField<StudentPreferences>(s.preferences, {});
    const supportLabels = needs.map((k) => getSupportLabel(k).label);

    // 2. Load optional lesson topic
    let lessonTopic = "General classroom learning";
    if (lesson_id) {
      const [lessonRows] = await pool.execute<RowDataPacket[]>(
        `SELECT title, subject, grade FROM lessons WHERE id = ? LIMIT 1`,
        [lesson_id]
      );
      if (lessonRows.length > 0) {
        const l = lessonRows[0];
        lessonTopic = `${l.title} (${l.subject}, ${l.grade})`;
      }
    }

    const systemPrompt = getIepSystemPrompt();
    const userPrompt = `
Student pseudonym: ${s.pseudonym}
Grade: ${prefs.grade || "Grade 5"}
Chosen learning supports: ${supportLabels.length > 0 ? supportLabels.join(", ") : "None specified"}
Preferred mode: ${prefs.preferred_mode || "read"}
Strengths: ${prefs.strengths || "Not specified"}
Current challenge: ${prefs.current_challenge || "Not specified"}
Lesson topic: ${lessonTopic}
Goal focus: ${goal_focus || "Build confidence and understanding with the chosen supports"}
`.trim();

    // 3. Call Ollama + validate Zod + check forbidden words (retry once if needed)
    let totalSeconds = 0;
    let firstRes = await askJSON(systemPrompt, userPrompt);
    totalSeconds += firstRes.seconds;

    let validated = IepOutputSchema.safeParse(firstRes.data);
    let forbidden = validated.success ? findForbiddenWordsInIep(validated.data) : [];

    if (!validated.success || forbidden.length > 0) {
      const errReason = !validated.success
        ? validated.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
        : `Forbidden words found: ${forbidden.join(", ")}. Remove them completely.`;

      const retryPrompt = `${userPrompt}\n\nYour previous response failed validation:\n${errReason}\nReturn ONLY valid JSON with positive, non-diagnostic language.`;
      const retryRes = await askJSON(systemPrompt, retryPrompt);
      totalSeconds += retryRes.seconds;
      validated = IepOutputSchema.safeParse(retryRes.data);
      forbidden = validated.success ? findForbiddenWordsInIep(validated.data) : [];
    }

    if (!validated.success || forbidden.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "The AI could not draft a clean, strengths-based IEP right now. Please try regenerating.",
        },
        { status: 422 }
      );
    }

    const newPlan = validated.data;

    // 4. Load existing history and upsert
    const [existingRows] = await pool.execute<RowDataPacket[]>(
      `SELECT content FROM ieps WHERE student_id = ? LIMIT 1`,
      [studentId]
    );
    const existing =
      existingRows.length > 0
        ? parseJsonField<Partial<IepStoredContent>>(existingRows[0].content, {})
        : {};
    const prevHistory = Array.isArray(existing.history) ? existing.history : [];

    const newEntry = {
      created_at: new Date().toISOString(),
      label: goal_focus ? `AI draft (${goal_focus})` : `AI draft (${lessonTopic})`,
      goal_focus: goal_focus || undefined,
      plan: newPlan,
    };

    const stored: IepStoredContent = {
      current: newPlan,
      history: [newEntry, ...prevHistory].slice(0, 10),
    };

    await pool.execute(
      `INSERT INTO ieps (student_id, content)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE content = VALUES(content), updated_at = CURRENT_TIMESTAMP`,
      [studentId, JSON.stringify(stored)]
    );

    return NextResponse.json({
      ok: true,
      current: stored.current,
      history: stored.history,
      seconds: Math.round(totalSeconds * 10) / 10,
    });
  } catch (err: unknown) {
    console.error(`[POST /api/students/${id}/iep]`, err);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not generate the IEP draft. Make sure Ollama and MySQL are running.",
      },
      { status: 500 }
    );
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
    return NextResponse.json({ ok: false, error: "Could not read your edits." }, { status: 400 });
  }

  const parsedPlan = IepOutputSchema.safeParse((body as { plan?: unknown })?.plan);
  if (!parsedPlan.success) {
    return NextResponse.json(
      { ok: false, error: "Please make sure every IEP section has at least one item." },
      { status: 400 }
    );
  }

  const forbidden = findForbiddenWordsInIep(parsedPlan.data);
  if (forbidden.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Please avoid diagnostic or negative words (${forbidden.join(", ")}) in the IEP.`,
      },
      { status: 400 }
    );
  }

  try {
    const [existingRows] = await pool.execute<RowDataPacket[]>(
      `SELECT content FROM ieps WHERE student_id = ? LIMIT 1`,
      [studentId]
    );
    const existing =
      existingRows.length > 0
        ? parseJsonField<Partial<IepStoredContent>>(existingRows[0].content, {})
        : {};
    const prevHistory = Array.isArray(existing.history) ? existing.history : [];

    const updatedStored: IepStoredContent = {
      current: parsedPlan.data,
      history: [
        {
          created_at: new Date().toISOString(),
          label: "Edited by teacher",
          plan: parsedPlan.data,
        },
        ...prevHistory,
      ].slice(0, 10),
    };

    await pool.execute(
      `INSERT INTO ieps (student_id, content)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE content = VALUES(content), updated_at = CURRENT_TIMESTAMP`,
      [studentId, JSON.stringify(updatedStored)]
    );

    return NextResponse.json({
      ok: true,
      current: updatedStored.current,
      history: updatedStored.history,
    });
  } catch (err: unknown) {
    console.error(`[PATCH /api/students/${id}/iep]`, err);
    return NextResponse.json(
      { ok: false, error: "Could not save IEP edits right now." },
      { status: 500 }
    );
  }
}
