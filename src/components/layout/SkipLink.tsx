/**
 * src/components/layout/SkipLink.tsx
 *
 * WCAG 2.4.1 — Bypass Blocks.
 * Visually hidden until focused; jumps keyboard focus to #main-content.
 * Must be the FIRST focusable element in the DOM.
 */
export default function SkipLink() {
  return (
    <a href="#main-content" className="skip-to-content">
      Skip to main content
    </a>
  );
}
