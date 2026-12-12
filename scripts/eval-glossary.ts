/**
 * scripts/eval-glossary.ts
 *
 * Evaluates the 10 test lessons in data/test-lessons.json:
 *   - Average sentence length (words)
 *   - Number of glossary terms matched
 *   - Time taken (ms)
 *
 * Run: npm run eval
 */

import fs from "node:fs";
import path from "node:path";
import { matchGlossaryTerms, formatGlossaryPromptBlock } from "../src/lib/glossary";

interface TestLesson {
  id: number;
  language: string;
  title: string;
  text: string;
}

function avgSentenceWords(text: string): number {
  const sentences = text
    .split(/[.!?।]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return 0;
  const totalWords = sentences.reduce(
    (sum, s) => sum + s.split(/\s+/).filter(Boolean).length,
    0
  );
  return Math.round((totalWords / sentences.length) * 10) / 10;
}

function main() {
  const filePath = path.resolve(process.cwd(), "data", "test-lessons.json");
  const lessons = JSON.parse(fs.readFileSync(filePath, "utf8")) as TestLesson[];

  console.log("\nAashaDhara — Glossary & Sentence Evaluation (10 Test Lessons)");
  console.log("──────────────────────────────────────────────────────────────────────────────");
  console.log("ID | Lang | Avg Words/Sent | Glossary Matches | Time (ms) | Title");
  console.log("──────────────────────────────────────────────────────────────────────────────");

  for (const lesson of lessons) {
    const t0 = performance.now();
    const matched = matchGlossaryTerms(lesson.text);
    const _promptBlock = formatGlossaryPromptBlock(matched);
    const avgWords = avgSentenceWords(lesson.text);
    const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;

    console.log(
      `${String(lesson.id).padEnd(2)} | ${lesson.language.padEnd(4)} | ${String(avgWords).padEnd(14)} | ${String(matched.length).padEnd(16)} | ${String(elapsedMs).padEnd(9)} | ${lesson.title}`
    );
  }
  console.log("──────────────────────────────────────────────────────────────────────────────\n");
}

main();
