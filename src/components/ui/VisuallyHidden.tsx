/**
 * src/components/ui/VisuallyHidden.tsx
 *
 * Renders content that is invisible to sighted users but
 * announced by screen readers. Use for supplementary labels
 * and state descriptions, NOT as a replacement for visible text.
 *
 * @example
 * <VisuallyHidden>Sorted by date, ascending</VisuallyHidden>
 */
import type { ElementType, ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Render as a different element. Defaults to "span". */
  as?: ElementType;
}

export default function VisuallyHidden({ children, as: Tag = "span" }: Props) {
  return <Tag className="sr-only">{children}</Tag>;
}
