/**
 * src/app/api/lessons/[id]/generate/route.ts
 *
 * POST /api/lessons/[id]/generate
 * Body: { part: "simplify" | "visual_quiz" | "teacher_plan" }
 *
 * 1. Loads lesson from MySQL
 * 2. Truncates original_text to ~3000 chars if longer
 * 3. Calls askJSON() + validates with Zod (retries once on Zod error)
 * 4. Runs post-checks:
 *    (a) Splits easy_read sentences > 8 words if possible, else flags them
 *    (b) Sets grounding_warning if a quiz question uses a capitalized term or number not in lesson text
 *    (c) Ensures correct_index is within [0, options.length - 1]
 * 5. Upserts into `materials` table (by lesson_id + type)
 * 6. Returns { ok, part, seconds, truncated, data, warnings }
 */

import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";
import { askJSON } from "@/lib/ollama";
import { getSystemPrompt } from "@/lib/prompts";
import { matchGlossaryTerms, formatGlossaryPromptBlock } from "@/lib/glossary";
import {
  GeneratePartSchema,
  SimplifyOutputSchema,
  VisualQuizOutputSchema,
  TeacherPlanOutputSchema,
  type GeneratePart,
  type SimplifyOutput,
  type VisualQuizOutput,
  type TeacherPlanOutput,
} from "@/lib/schemas";

export const dynamic = "force-dynamic";

const MAX_TEXT_CHARS = 3000;

interface LessonRow extends RowDataPacket {
  id: number;
  title: string;
  subject: string;
  grade: string;
  language: string;
  original_text: string;
}

/* ── Helpers ────────────────────────────────────────────────── */

function truncateLessonText(raw: string): { text: string; truncated: boolean } {
  const clean = raw.trim();
  if (clean.length <= MAX_TEXT_CHARS) {
    return { text: clean, truncated: false };
  }
  const slice = clean.slice(0, MAX_TEXT_CHARS);
  const lastBreak = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf(" "));
  const text = (lastBreak > MAX_TEXT_CHARS * 0.8 ? slice.slice(0, lastBreak + 1) : slice).trim();
  return { text, truncated: true };
}

function countWords(sentence: string): number {
  return sentence.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Post-check (a): split easy_read sentences > 8 words on natural connectors
 * if both halves are ≤ 8 words; otherwise keep and flag.
 */
function postCheckEasyRead(sentences: string[]): {
  sentences: string[];
  warnings: string[];
} {
  const result: string[] = [];
  const warnings: string[] = [];
  const splitters = ["; ", ", ", " and ", " but ", " because ", " so "];

  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;

    if (countWords(s) <= 8) {
      result.push(s);
      continue;
    }

    let wasSplit = false;
    for (const sep of splitters) {
      const idx = s.toLowerCase().indexOf(sep);
      if (idx > 0) {
        const left = s.slice(0, idx).trim().replace(/[,;]+$/, "") + ".";
        const rightRaw = s.slice(idx + sep.length).trim();
        const right = rightRaw.charAt(0).toUpperCase() + rightRaw.slice(1);
        if (
          countWords(left) >= 2 &&
          countWords(left) <= 8 &&
          countWords(right) >= 2 &&
          countWords(right) <= 8
        ) {
          result.push(left, right);
          wasSplit = true;
          break;
        }
      }
    }

    if (!wasSplit) {
      result.push(s);
      warnings.push(
        `Easy Read sentence has ${countWords(s)} words (target is 8): "${s}"`
      );
    }
  }

  return {
    sentences: result.slice(0, 12),
    warnings,
  };
}

/**
 * Post-check (b) & (c): validate correct_index and check quiz questions
 * for capitalized terms or numbers not found in the lesson text.
 */
function postCheckVisualQuiz(
  output: VisualQuizOutput,
  sourceText: string
): {
  output: VisualQuizOutput;
  groundingWarning: string | null;
  warnings: string[];
} {
  const warnings: string[] = [];
  const ungroundedTerms = new Set<string>();
  const ignoreCaps = new Set([
    "I",
    "A",
    "An",
    "The",
    "What",
    "Which",
    "Who",
    "Where",
    "When",
    "Why",
    "How",
    "In",
    "On",
    "At",
    "Is",
    "Are",
    "Do",
    "Does",
    "Can",
    "Why",
    "True",
    "False",
  ]);

  const checkedQuiz = output.quiz.map((q, idx) => {
    // (c) Ensure correct_index is valid
    let correctIndex = q.correct_index;
    if (correctIndex < 0 || correctIndex >= q.options.length) {
      warnings.push(
        `Question ${idx + 1} had invalid correct_index (${correctIndex}); adjusted to 0.`
      );
      correctIndex = 0;
    }

    // (b) Check numbers in the question
    const numbers = q.question.match(/\b\d+(?:[.,]\d+)?\b/g) ?? [];
    for (const num of numbers) {
      if (!sourceText.includes(num)) {
        ungroundedTerms.add(num);
      }
    }

    // (b) Check capitalized words after the first word
    const words = q.question.split(/\s+/);
    for (let wIdx = 1; wIdx < words.length; wIdx++) {
      const cleaned = words[wIdx].replace(/[^A-Za-z0-9-]/g, "");
      if (
        cleaned.length >= 2 &&
        /^[A-Z][a-zA-Z0-9-]+$/.test(cleaned) &&
        !ignoreCaps.has(cleaned) &&
        !sourceText.toLowerCase().includes(cleaned.toLowerCase())
      ) {
        ungroundedTerms.add(cleaned);
      }
    }

    return {
      ...q,
      correct_index: correctIndex,
    };
  });

  const groundingWarning =
    ungroundedTerms.size > 0
      ? `Quiz may mention term(s) or number(s) not in the lesson text: ${Array.from(
          ungroundedTerms
        ).join(", ")}. Please review.`
      : null;

  if (groundingWarning) {
    warnings.push(groundingWarning);
  }

  return {
    output: {
      visual_steps: output.visual_steps,
      quiz: checkedQuiz,
    },
    groundingWarning,
    warnings,
  };
}

async function upsertMaterial(
  lessonId: number,
  type: "easy_read" | "listen" | "visual" | "quiz" | "teacher_plan",
  content: unknown
) {
  await pool.execute(
    `INSERT INTO materials (lesson_id, type, content)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       content = VALUES(content),
       generated_at = CURRENT_TIMESTAMP`,
    [lessonId, type, JSON.stringify(content)]
  );
}

/* ── Route Handler ──────────────────────────────────────────── */

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const lessonId = Number(id);

  if (!Number.isInteger(lessonId) || lessonId <= 0) {
    return NextResponse.json(
      { ok: false, error: "That lesson link does not look valid." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read your request. Please try again." },
      { status: 400 }
    );
  }

  const bodyTyped = body as { part?: unknown; languageOverride?: unknown };
  const partResult = GeneratePartSchema.safeParse(bodyTyped?.part);
  if (!partResult.success) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Please choose a valid part: "simplify", "visual_quiz", or "teacher_plan".',
      },
      { status: 400 }
    );
  }
  const part: GeneratePart = partResult.data;
  const languageOverride =
    bodyTyped?.languageOverride === "en" || bodyTyped?.languageOverride === "ne"
      ? bodyTyped.languageOverride
      : null;

  try {
    // 1. Load lesson
    const [rows] = await pool.execute<LessonRow[]>(
      `SELECT id, title, subject, grade, language, original_text
       FROM lessons
       WHERE id = ?
       LIMIT 1`,
      [lessonId]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "We could not find that lesson." },
        { status: 404 }
      );
    }

    const lesson = rows[0];
    const { text: sourceText, truncated } = truncateLessonText(
      lesson.original_text
    );

    const targetLang = languageOverride ?? lesson.language;
    const matchedTerms =
      targetLang === "ne" ? matchGlossaryTerms(sourceText) : [];
    const glossaryBlock = formatGlossaryPromptBlock(matchedTerms);
    const systemPrompt = getSystemPrompt(part, targetLang, glossaryBlock);
    const baseUserPrompt = `Lesson Title: ${lesson.title}\nSubject: ${lesson.subject}\nGrade: ${lesson.grade}\n\nLesson Text:\n${sourceText}`;

    const schemaMap = {
      simplify: SimplifyOutputSchema,
      visual_quiz: VisualQuizOutputSchema,
      teacher_plan: TeacherPlanOutputSchema,
    } as const;
    const schema = schemaMap[part];

    // 2. Call askJSON and validate with Zod (retry once if invalid)
    let totalSeconds = 0;
    let firstRes = await askJSON(systemPrompt, baseUserPrompt);
    totalSeconds += firstRes.seconds;

    let validated = schema.safeParse(firstRes.data);
    if (!validated.success) {
      const zodErrors = validated.error.issues
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; ");

      const retryPrompt = `${baseUserPrompt}\n\nYour previous JSON response had validation errors:\n${zodErrors}\n\nPlease fix those errors and return ONLY valid JSON matching the exact shape.`;
      const retryRes = await askJSON(systemPrompt, retryPrompt);
      totalSeconds += retryRes.seconds;
      validated = schema.safeParse(retryRes.data);
    }

    if (!validated.success) {
      console.error(
        `[generate:${part}] Zod validation failed after retry:`,
        validated.error.issues
      );
      return NextResponse.json(
        {
          ok: false,
          error:
            "The AI could not format this section cleanly right now. Please try generating it again.",
        },
        { status: 422 }
      );
    }

    // 3. Post-checks + Save to `materials` table
    const roundedSeconds = Math.round(totalSeconds * 10) / 10;

    if (part === "simplify") {
      const parsedData = validated.data as SimplifyOutput;
      const easyCheck = postCheckEasyRead(parsedData.easy_read);

      const easyReadContent = {
        summary: parsedData.summary,
        key_words: parsedData.key_words,
        easy_read: easyCheck.sentences,
        warnings: easyCheck.warnings,
        language: targetLang,
        approved: false,
      };
      const listenContent = {
        listen_script: parsedData.listen_script,
        language: targetLang,
        approved: false,
      };

      await upsertMaterial(lessonId, "easy_read", easyReadContent);
      await upsertMaterial(lessonId, "listen", listenContent);

      return NextResponse.json({
        ok: true,
        part,
        seconds: roundedSeconds,
        truncated,
        warnings: easyCheck.warnings,
        data: {
          ...easyReadContent,
          listen_script: parsedData.listen_script,
        },
      });
    }

    if (part === "visual_quiz") {
      const parsedData = validated.data as VisualQuizOutput;
      const vqCheck = postCheckVisualQuiz(parsedData, sourceText);

      const visualContent = {
        visual_steps: vqCheck.output.visual_steps,
      };
      const quizContent = {
        quiz: vqCheck.output.quiz,
        grounding_warning: vqCheck.groundingWarning,
      };

      await upsertMaterial(lessonId, "visual", visualContent);
      await upsertMaterial(lessonId, "quiz", quizContent);

      return NextResponse.json({
        ok: true,
        part,
        seconds: roundedSeconds,
        truncated,
        warnings: vqCheck.warnings,
        data: {
          visual_steps: vqCheck.output.visual_steps,
          quiz: vqCheck.output.quiz,
          grounding_warning: vqCheck.groundingWarning,
        },
      });
    }

    // part === "teacher_plan"
    const teacherPlanContent = validated.data as TeacherPlanOutput;
    await upsertMaterial(lessonId, "teacher_plan", teacherPlanContent);

    return NextResponse.json({
      ok: true,
      part,
      seconds: roundedSeconds,
      truncated,
      warnings: [],
      data: teacherPlanContent,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[POST /api/lessons/${id}/generate]`, message);
    return NextResponse.json(
      {
        ok: false,
        error:
          "We could not generate the lesson materials right now. Make sure Ollama and MySQL are running, then try again.",
      },
      { status: 500 }
    );
  }
}
