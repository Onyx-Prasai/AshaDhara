/**
 * src/lib/schemas.ts
 *
 * Zod schemas for the three AI generation parts:
 *   - Part A: "simplify"     (summary, key_words, easy_read, listen_script)
 *   - Part B: "visual_quiz"  (visual_steps, quiz)
 *   - Part C: "teacher_plan" (objectives, activity, discussion_questions, assessment_tip)
 */

import { z } from "zod";

export const GeneratePartSchema = z.enum([
  "simplify",
  "visual_quiz",
  "teacher_plan",
]);
export type GeneratePart = z.infer<typeof GeneratePartSchema>;

/* ── PART A: Simplify (Easy Read + Listen) ─────────────────── */
export const KeyWordSchema = z.object({
  word: z.string().trim().min(1),
  simple_meaning: z.string().trim().min(1),
});

export const SimplifyOutputSchema = z.object({
  summary: z.string().trim().min(1),
  key_words: z.array(KeyWordSchema).min(1).max(6),
  easy_read: z.array(z.string().trim().min(1)).min(1).max(12),
  listen_script: z.string().trim().min(1),
});

export type SimplifyOutput = z.infer<typeof SimplifyOutputSchema>;

/* ── PART B: Visual Steps + Quiz ───────────────────────────── */
export const VisualStepSchema = z.object({
  step_number: z.coerce.number().int().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  icon_hint: z.string().trim().min(1),
  alt_text: z.string().trim().min(1),
});

export const QuizQuestionSchema = z.object({
  question: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).min(2).max(3),
  correct_index: z.coerce.number().int().min(0).max(2),
  hint: z.string().trim().min(1),
  kind_feedback_correct: z.string().trim().min(1),
  kind_feedback_retry: z.string().trim().min(1),
});

export const VisualQuizOutputSchema = z.object({
  visual_steps: z.array(VisualStepSchema).min(3).max(6),
  quiz: z.array(QuizQuestionSchema).length(4),
});

export type VisualQuizOutput = z.infer<typeof VisualQuizOutputSchema>;

/* ── PART C: Teacher Plan ──────────────────────────────────── */
export const TeacherPlanOutputSchema = z.object({
  objectives: z.array(z.string().trim().min(1)).min(1).max(3),
  activity: z.string().trim().min(1),
  discussion_questions: z.array(z.string().trim().min(1)).min(1).max(3),
  assessment_tip: z.string().trim().min(1),
});

export type TeacherPlanOutput = z.infer<typeof TeacherPlanOutputSchema>;
