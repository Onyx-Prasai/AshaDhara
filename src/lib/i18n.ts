/**
 * src/lib/i18n.ts
 *
 * Interface labels in English ("en") and Nepali ("ne").
 * Includes a clean English fallback marked with [EN] if a key is missing.
 */

export type UiLanguage = "en" | "ne";

const EN_LABELS = {
  nav_dashboard: "Dashboard",
  nav_lessons: "Lessons",
  nav_students: "Students",
  nav_progress: "Progress",
  nav_settings: "Settings",
  nav_about: "About & Privacy",
  btn_accessibility: "Accessibility",
  btn_keyboard_help: "Keyboard help",
  btn_new_lesson: "+ New lesson",
  btn_print_lesson: "Print lesson",
  btn_save: "Save",
  btn_cancel: "Cancel",
  mode_read: "Read",
  mode_listen: "Listen",
  mode_see: "See",
  mode_practice: "Practice",
  demo_teacher: "Demo Teacher",
} as const;

export type LabelKey = keyof typeof EN_LABELS;

const NE_LABELS: Partial<Record<LabelKey, string>> = {
  nav_dashboard: "ड्यासबोर्ड",
  nav_lessons: "पाठहरू",
  nav_students: "विद्यार्थीहरू",
  nav_progress: "प्रगति",
  nav_settings: "सेटिङहरू",
  nav_about: "बारेमा र गोपनीयता",
  btn_accessibility: "पहुँच सेटिङ",
  btn_keyboard_help: "किबोर्ड मद्दत",
  btn_new_lesson: "+ नयाँ पाठ",
  btn_print_lesson: "पाठ प्रिन्ट गर्नुहोस्",
  btn_save: "सुरक्षित गर्नुहोस्",
  btn_cancel: "रद्द गर्नुहोस्",
  mode_read: "पढ्नुहोस्",
  mode_listen: "सुन्नुहोस्",
  mode_see: "हेर्नुहोस्",
  mode_practice: "अभ्यास",
  demo_teacher: "डेमो शिक्षक",
};

export function t(lang: UiLanguage, key: LabelKey): string {
  if (lang === "ne") {
    const translated = NE_LABELS[key];
    if (translated) return translated;
    return `${EN_LABELS[key]} [EN]`;
  }
  return EN_LABELS[key];
}
