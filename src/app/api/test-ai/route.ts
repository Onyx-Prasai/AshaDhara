/**
 * src/app/api/test-ai/route.ts
 *
 * GET /api/test-ai
 * ─────────────────
 * Sends a short water-cycle paragraph to Ollama and returns:
 *   { ok, seconds, data }  — data is the parsed JSON the model returned.
 *
 * Used only for verifying the Ollama connection during development.
 */

import { NextResponse } from "next/server";
import { askJSON, AI_SAFETY_RULES } from "@/lib/ollama";

export const dynamic = "force-dynamic";

const TEST_LESSON = `
The water cycle describes how water moves continuously through Earth's systems.
Water evaporates from oceans, lakes, and rivers when the sun heats it, turning
liquid water into water vapour that rises into the air. As it rises, the vapour
cools and condenses into tiny droplets, forming clouds. When enough droplets
collect, they fall back to Earth as precipitation — rain, snow, sleet or hail.
This water flows into rivers and oceans or soaks into the ground, and the
cycle begins again.
`.trim();

const SYSTEM = `
${AI_SAFETY_RULES}

Your task: Read the lesson text and return a JSON object with exactly these keys:
  "summary"   – one sentence (max 20 words) summarising the lesson
  "keywords"  – an array of 3–5 key vocabulary words from the text
  "emoji"     – one emoji that represents the lesson topic
`.trim();

export async function GET() {
  try {
    const { data, seconds } = await askJSON<{
      summary: string;
      keywords: string[];
      emoji: string;
    }>(SYSTEM, `Lesson text:\n\n${TEST_LESSON}`);

    return NextResponse.json({ ok: true, seconds, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[/api/test-ai]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
