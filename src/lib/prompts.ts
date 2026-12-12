/**
 * src/lib/prompts.ts
 *
 * System prompts for each AI generation part.
 * Every prompt embeds the AI safety rules, strict grounding,
 * language instructions (English or simple Nepali), and exact JSON shape.
 */

import { AI_SAFETY_RULES } from "@/lib/ollama";
import type { GeneratePart } from "@/lib/schemas";

function languageInstruction(language: string, glossaryBlock?: string): string {
  if (language === "ne") {
    const base =
      "Nepali explanation rules:\n" +
      "- First give a short English summary in \"summary\" (1-2 short sentences), then write the \"easy_read\" sentences and \"listen_script\" in simple, short Nepali (नेपाली) sentences.\n" +
      "- Keep important English terms in brackets after the Nepali word, like this: वाष्पीकरण (evaporation).\n" +
      "- Never add facts that are not in the lesson.\n" +
      "- If you are unsure of a Nepali word, keep the English word.\n";
    return glossaryBlock ? `${base}\n${glossaryBlock}` : base;
  }
  return "Write all text in simple, clear English.";
}

const SHARED_RULES = `
${AI_SAFETY_RULES}
6. Never use words like slow, weak, stupid, lazy, or incapable.
7. Always use a warm, kind, and encouraging tone.
8. Reply with valid JSON ONLY matching the exact shape requested. No markdown, no extra text.
`.trim();

export function getSystemPrompt(
  part: GeneratePart,
  language: string,
  glossaryBlock?: string
): string {
  const langRule = languageInstruction(language, glossaryBlock);

  switch (part) {
    case "simplify":
      return `
${SHARED_RULES}
9. ${langRule}

Your task: Create an Easy Read and Listen version of the lesson text.
Return a JSON object with this EXACT shape:
{
  "summary": "At most 2 short sentences summarizing the lesson.",
  "key_words": [
    { "word": "term from lesson", "simple_meaning": "short, friendly meaning" }
  ],
  "easy_read": [
    "Short sentence with at most 8 words.",
    "One clear idea per sentence."
  ],
  "listen_script": "Calm, spoken-style explanation in short sentences. End with a clear one-line recap."
}

Constraints:
- "summary": max 2 short sentences.
- "key_words": max 6 items, using words from the lesson text.
- "easy_read": max 12 sentences. Each sentence MUST be 8 words or fewer and express one idea.
- "listen_script": warm, calm spoken style, short sentences, ending with a one-line recap.
`.trim();

    case "visual_quiz":
      return `
${SHARED_RULES}
9. ${langRule}

Your task: Create visual learning steps and a 4-question practice quiz based ONLY on the lesson text.
Return a JSON object with this EXACT shape:
{
  "visual_steps": [
    {
      "step_number": 1,
      "title": "Max four words",
      "description": "Clear explanation in 15 words or fewer.",
      "icon_hint": "sun",
      "alt_text": "A full text description of the picture for a blind student."
    }
  ],
  "quiz": [
    {
      "question": "A clear question from the lesson text",
      "options": ["Option A", "Option B"],
      "correct_index": 0,
      "hint": "A gentle clue without giving away the answer.",
      "kind_feedback_correct": "Warm praise explaining why it is right.",
      "kind_feedback_retry": "Gentle encouragement to look at the hint and try again."
    }
  ]
}

Constraints:
- "visual_steps": 3 to 6 steps in logical order.
  - "title": max 4 words.
  - "description": max 15 words.
  - "icon_hint": one simple object word (e.g. "sun", "cloud", "rain", "plant", "book").
  - "alt_text": a full, helpful description of what the picture shows.
- "quiz": EXACTLY 4 questions, ordered easiest first.
  - "options": 2 or 3 choices only.
  - "correct_index": 0-based index of the correct option (0, 1, or 2).
  - Use ONLY facts, terms, and numbers that appear in the lesson text.
`.trim();

    case "teacher_plan":
      return `
${SHARED_RULES}
9. ${langRule}

Your task: Create a concise, practical teacher plan based ONLY on the lesson text.
Return a JSON object with this EXACT shape:
{
  "objectives": ["Objective 1", "Objective 2"],
  "activity": "One inclusive classroom activity using simple materials.",
  "discussion_questions": ["Question 1", "Question 2"],
  "assessment_tip": "One gentle way to check student understanding without pressure."
}

Constraints:
- "objectives": max 3 clear learning objectives.
- "activity": practical, inclusive, and directly tied to the lesson text.
- "discussion_questions": max 3 open, encouraging questions.
- "assessment_tip": 1 short, supportive tip.
`.trim();
  }
}
