/**
 * src/hooks/useA11ySettings.ts
 *
 * Manages all accessibility preferences (persisted per user in localStorage
 * and applied as data-* attributes on <html>).
 */
"use client";

import { useState, useCallback, useEffect } from "react";

export interface A11ySettings {
  theme: "light" | "dark" | "high-contrast";
  fontSize: "sm" | "md" | "lg" | "xl";
  dyslexicFont: boolean;
  lineSpacing: "normal" | "relaxed" | "loose";
  letterSpacing: "normal" | "wide" | "extra";
  reducedMotion: boolean;
  language: "en" | "ne";
  readingRuler: boolean;
  wordHighlight: boolean;
  syllableSpacing: boolean;
  bgTint: "none" | "cream" | "blue" | "green";
  calmMode: boolean;
  breakReminder: boolean;
  largeTargets: boolean;
  textOnly: boolean;
}

export const A11Y_DEFAULTS: A11ySettings = {
  theme: "light",
  fontSize: "md",
  dyslexicFont: false,
  lineSpacing: "normal",
  letterSpacing: "normal",
  reducedMotion: false,
  language: "en",
  readingRuler: false,
  wordHighlight: true,
  syllableSpacing: false,
  bgTint: "none",
  calmMode: false,
  breakReminder: false,
  largeTargets: false,
  textOnly: false,
};

const BASE_STORAGE_KEY = "aashadhara-a11y";

function getStorageKey(userEmail?: string | null): string {
  return userEmail ? `${BASE_STORAGE_KEY}:${userEmail}` : BASE_STORAGE_KEY;
}

export function applyA11ySettings(settings: A11ySettings): void {
  const html = document.documentElement;
  html.setAttribute("data-theme", settings.theme);
  html.setAttribute("data-font-size", settings.fontSize);
  html.setAttribute("data-dyslexic", settings.dyslexicFont ? "true" : "false");
  html.setAttribute("data-line-spacing", settings.lineSpacing);
  html.setAttribute("data-letter-spacing", settings.letterSpacing);
  html.setAttribute(
    "data-reduced-motion",
    settings.reducedMotion || settings.calmMode ? "true" : "false"
  );
  html.setAttribute("lang", settings.language);
  html.setAttribute("data-syllable-spacing", settings.syllableSpacing ? "true" : "false");
  html.setAttribute("data-bg-tint", settings.bgTint);
  html.setAttribute("data-calm", settings.calmMode ? "true" : "false");
  html.setAttribute("data-large-targets", settings.largeTargets ? "true" : "false");
  html.setAttribute("data-text-only", settings.textOnly ? "true" : "false");
}

export function useA11ySettings(userEmail?: string | null) {
  const [settings, setSettings] = useState<A11ySettings>(A11Y_DEFAULTS);
  const storageKey = getStorageKey(userEmail);

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(storageKey) ??
        localStorage.getItem(BASE_STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Partial<A11ySettings>;
        const merged: A11ySettings = { ...A11Y_DEFAULTS, ...stored };
        setSettings(merged);
        applyA11ySettings(merged);
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const updateSettings = useCallback(
    (patch: Partial<A11ySettings>) => {
      setSettings((prev) => {
        const next: A11ySettings = { ...prev, ...patch };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
          localStorage.setItem(BASE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        applyA11ySettings(next);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("aashadhara-a11y-change", { detail: next })
          );
        }
        return next;
      });
    },
    [storageKey]
  );

  return { settings, updateSettings } as const;
}
