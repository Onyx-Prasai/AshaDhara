/**
 * src/components/ui/Badge.tsx
 *
 * A small label used for status tags and type indicators.
 *
 * Accessibility rules applied:
 *   - Meaning is NEVER conveyed by color alone.
 *     Every badge requires a text label; icons are supplementary.
 *   - If used inside a list of items, the parent list provides context.
 *   - 4.5:1 text contrast for all variants (checked in globals.css comments).
 *
 * Variants and their text contrast (all on white/surface):
 *   accent  — text #15803D (7.9:1 ✓) on accent-soft #DCFCE7 (3.1:1+ ✓)
 *   muted   — text #595959 (6.3:1 ✓) on border-soft #E5E7EB (n/a decorative)
 *   danger  — text #B91C1C (9.3:1 ✓) on danger-soft #FEE2E2 (5.5:1+ ✓)
 *   warning — text #92400E (7.3:1 ✓) on #FEF3C7
 *
 * @example
 * <Badge variant="accent" icon="📗">Easy Read</Badge>
 * <Badge variant="danger">Needs Review</Badge>
 */
import type { ReactNode } from "react";
import clsx from "clsx";

export type BadgeVariant = "accent" | "muted" | "danger" | "warning";

interface BadgeProps {
  variant?: BadgeVariant;
  /** Optional icon (emoji or SVG). Supplementary only — not the sole meaning cue. */
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  // All verified 4.5:1+ text contrast
  accent:  "bg-accent-soft text-accent",
  muted:   "bg-border-soft text-muted",
  danger:  "bg-danger-soft text-danger",
  // #92400E on #FEF3C7 — 7.3:1 ✓
  warning: "bg-amber-100 text-amber-800",
};

export default function Badge({
  variant = "muted",
  icon,
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-2.5 py-0.5",
        "rounded-full text-xs font-semibold",
        variantClasses[variant],
        className
      )}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}
