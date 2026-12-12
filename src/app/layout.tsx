/**
 * src/app/layout.tsx
 *
 * Root layout — server component.
 *
 * Responsibilities:
 *   1. Load fonts (Inter + Atkinson Hyperlegible) via next/font
 *   2. Inject a tiny inline script that reads localStorage and sets
 *      data-* attributes on <html> BEFORE hydration → no theme flash
 *   3. Apply font CSS variables on <html>
 *   4. Render <AppShell> (client component) with page children
 */

import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";

/* ── Metadata ───────────────────────────────────────────────── */
export const metadata: Metadata = {
  title: {
    template: "%s | AashaDhara",
    default:  "AashaDhara — Inclusive Learning Companion",
  },
  description:
    "One lesson. Every child. Their own way to understand. " +
    "AI-powered accessible learning materials for every student.",
};

/* ── Anti-flash theme script ────────────────────────────────── */
// Runs synchronously before React hydrates. Reads persisted a11y settings
// and applies data-* attributes on <html> so the correct theme/font renders
// on first paint, preventing a flash of unstyled / wrong-theme content.
const THEME_SCRIPT = `
(function(){
  try {
    var s = JSON.parse(localStorage.getItem('aashadhara-a11y') || '{}');
    var h = document.documentElement;
    if (s.theme)        h.setAttribute('data-theme',         s.theme);
    if (s.fontSize)     h.setAttribute('data-font-size',     s.fontSize);
    if (s.dyslexicFont) h.setAttribute('data-dyslexic',      'true');
    if (s.lineSpacing)  h.setAttribute('data-line-spacing',  s.lineSpacing);
    if (s.reducedMotion)h.setAttribute('data-reduced-motion','true');
    if (s.language)     h.setAttribute('lang',               s.language);
  } catch(e) {}
})();
`.trim();

/* ── Layout ─────────────────────────────────────────────────── */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-font-size="md"
      data-dyslexic="false"
      data-line-spacing="normal"
      data-reduced-motion="false"
      suppressHydrationWarning /* html attrs mutated by anti-flash script */
    >
      <head>
        {/* Anti-flash: apply stored settings before first paint */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
