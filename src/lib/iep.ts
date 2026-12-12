/**
 * src/lib/iep.ts
 *
 * Zod schema, strengths-based system prompt, and forbidden-word safety check
 * for Individualized Education Plan (IEP) drafts.
 */

import { z } from "zod";
import { AI_SAFETY_RULES } from "@/lib/ollama";

export const IepOutputSchema = z.object({
  strengths: z.array(z.string().trim().min(1)).min(1).max(4),
  barriers: z.array(z.string().trim().min(1)).min(1).max(4),
  weekly_goal: z.string().trim().min(1),
  teaching_methods: z.array(z.string().trim().min(1)).min(1).max(5),
  accommodations: z.array(z.string().trim().min(1)).min(1).max(5),
  how_we_will_measure_progress: z.array(z.string().trim().min(1)).min(1).max(3),
  family_support_tips: z.array(z.string().trim().min(1)).min(1).max(3),
  review_date_suggestion: z.string().trim().min(1),
});

export type IepPlan = z.infer<typeof IepOutputSchema>;

export interface IepHistoryEntry {
  created_at: string;
  label: string;
  goal_focus?: string;
  plan: IepPlan;
}

export interface IepStoredContent {
  current: IepPlan;
  history: IepHistoryEntry[];
}

export const FORBIDDEN_IEP_WORDS = [
  "slow",
  "weak",
  "stupid",
  "lazy",
  "retarded",
  "diagnosis",
] as const;

/**
 * Returns any forbidden words found as whole words (case-insensitive)
 * anywhere inside the IEP object.
 */
export function findForbiddenWordsInIep(plan: IepPlan): string[] {
  const allText = [
    ...plan.strengths,
    ...plan.barriers,
    plan.weekly_goal,
    ...plan.teaching_methods,
    ...plan.accommodations,
    ...plan.how_we_will_measure_progress,
    ...plan.family_support_tips,
    plan.review_date_suggestion,
  ].join(" ");

  const found: string[] = [];
  for (const word of FORBIDDEN_IEP_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "i");
    if (regex.test(allText)) {
      found.push(word);
    }
  }
  return found;
}

export function getIepSystemPrompt(): string {
  return `
${AI_SAFETY_RULES}

Additional rules for Individualized Education Plan (IEP) drafts:
6. Use positive, strengths-based, respectful language at all times.
7. NEVER diagnose or guess a medical or learning condition.
8. NEVER use any of these words: slow, weak, stupid, lazy, retarded, diagnosis.
9. "barriers" MUST describe barriers in the learning environment, materials, or teaching methods — NEVER problems with the child.
10. Use ONLY the student information and lesson topic provided. Do not invent facts.
11. End "review_date_suggestion" with a reminder that a teacher or special educator must review this draft with the family.
12. Reply with valid JSON ONLY matching this exact shape:
{
  "strengths": ["Up to 4 strengths"],
  "barriers": ["Up to 4 barriers in materials, methods, or environment"],
  "weekly_goal": "One clear, achievable weekly goal",
  "teaching_methods": ["Up to 5 inclusive teaching methods"],
  "accommodations": ["Up to 5 classroom accommodations matching the student's supports"],
  "how_we_will_measure_progress": ["Up to 3 gentle ways to notice progress"],
  "family_support_tips": ["Up to 3 simple, encouraging tips for home"],
  "review_date_suggestion": "Suggested review date (e.g. In 2 weeks) plus a note that a teacher or special educator must review it."
}
`.trim();
}
