/**
 * src/lib/glossary.ts
 *
 * Loads data/glossary.json and matches Class 4–8 terms present in lesson text.
 */

import fs from "node:fs";
import path from "node:path";

export interface GlossaryEntry {
  english: string;
  nepali: string;
  simple_meaning_nepali: string;
}

let cachedGlossary: GlossaryEntry[] | null = null;

export function getGlossary(): GlossaryEntry[] {
  if (cachedGlossary) return cachedGlossary;
  const filePath = path.resolve(process.cwd(), "data", "glossary.json");
  const raw = fs.readFileSync(filePath, "utf8");
  cachedGlossary = JSON.parse(raw) as GlossaryEntry[];
  return cachedGlossary;
}

/**
 * Find glossary terms that appear in the given lesson text
 * (case-insensitive whole-word/phrase match, including simple plurals).
 */
export function matchGlossaryTerms(lessonText: string): GlossaryEntry[] {
  const glossary = getGlossary();
  const matched: GlossaryEntry[] = [];
  const lowerText = lessonText.toLowerCase();

  for (const entry of glossary) {
    const escaped = entry.english
      .toLowerCase()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}s?\\b`, "i");
    if (regex.test(lowerText)) {
      matched.push(entry);
    }
  }

  return matched;
}

/**
 * Format matched glossary terms as an instruction block for the AI prompt.
 */
export function formatGlossaryPromptBlock(terms: GlossaryEntry[]): string {
  if (terms.length === 0) return "";
  const lines = terms
    .slice(0, 15)
    .map(
      (t) =>
        `- ${t.english} -> ${t.nepali} (${t.simple_meaning_nepali})`
    );
  return `Use these exact Nepali terms when they appear:\n${lines.join("\n")}`;
}
