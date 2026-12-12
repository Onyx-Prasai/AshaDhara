/**
 * src/components/ui/Heading.tsx
 *
 * Polymorphic heading component.
 *   - `as`   : HTML element to render (h1–h6, defaults to h2)
 *   - `size` : visual size, independent of the semantic level
 *
 * Rules enforced:
 *   - One <h1> per page — the caller is responsible.
 *   - Logical heading order maintained by correct `as` usage.
 *   - No skipped heading levels.
 *
 * @example
 * <Heading as="h1" size="xl">Dashboard</Heading>
 * <Heading as="h2" size="lg">Recent Lessons</Heading>
 * <Heading as="h3" size="md">Water Cycle</Heading>
 */
import type { ReactNode, HTMLAttributes } from "react";
import clsx from "clsx";

type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
type HeadingSize  = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  size?: HeadingSize;
  children: ReactNode;
}

const sizeClasses: Record<HeadingSize, string> = {
  "2xl": "text-4xl font-bold tracking-tight",
  xl:    "text-3xl font-bold tracking-tight",
  lg:    "text-2xl font-bold",
  md:    "text-xl font-semibold",
  sm:    "text-lg font-semibold",
  xs:    "text-base font-semibold",
};

/** Default visual size for each semantic level */
const defaultSizes: Record<HeadingLevel, HeadingSize> = {
  h1: "xl",
  h2: "lg",
  h3: "md",
  h4: "sm",
  h5: "xs",
  h6: "xs",
};

export default function Heading({
  as: Tag = "h2",
  size,
  children,
  className,
  ...rest
}: HeadingProps) {
  const resolvedSize = size ?? defaultSizes[Tag];
  return (
    <Tag
      className={clsx(
        sizeClasses[resolvedSize],
        "text-foreground",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
