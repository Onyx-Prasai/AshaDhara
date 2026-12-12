/**
 * src/lib/studentSupports.ts
 *
 * Shared definitions for student learning supports and preferences.
 * IMPORTANT: AashaDhara never diagnoses disabilities.
 * These are practical classroom supports chosen by the teacher with the family.
 */

export const LEARNING_SUPPORTS = [
  {
    key: "large_high_contrast",
    label: "Large text and high contrast",
    icon: "🔍",
  },
  {
    key: "listening",
    label: "Listening to the lesson",
    icon: "🎧",
  },
  {
    key: "pictures_steps",
    label: "Pictures and steps",
    icon: "🖼️",
  },
  {
    key: "very_short_sentences",
    label: "Very short sentences",
    icon: "📝",
  },
  {
    key: "extra_time_no_timers",
    label: "Extra time and no timers",
    icon: "⏱️",
  },
  {
    key: "calm_screen",
    label: "Calm screen with fewer things at once",
    icon: "🌿",
  },
  {
    key: "keyboard_only",
    label: "Keyboard only",
    icon: "⌨️",
  },
  {
    key: "voice_answers",
    label: "Voice answers",
    icon: "🎙️",
  },
  {
    key: "simple_nepali",
    label: "Simple Nepali",
    icon: "🇳🇵",
  },
  {
    key: "word_meanings",
    label: "Word meanings",
    icon: "📖",
  },
] as const;

export type SupportKey = (typeof LEARNING_SUPPORTS)[number]["key"];

export type PreferredMode = "read" | "listen" | "see" | "practice";

export interface StudentPreferences {
  grade?: string;
  strengths?: string;
  current_challenge?: string;
  preferred_mode?: PreferredMode;
  teacher_notes?: string;
}

export interface StudentRecord {
  id: number;
  class_id: number;
  class_name?: string;
  pseudonym: string;
  needs: SupportKey[];
  preferences: StudentPreferences;
  created_at?: string;
}

export function getSupportLabel(key: string): { label: string; icon: string } {
  const found = LEARNING_SUPPORTS.find((s) => s.key === key);
  return found ?? { label: key, icon: "✨" };
}
