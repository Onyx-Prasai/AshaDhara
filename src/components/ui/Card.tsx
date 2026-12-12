/**
 * src/components/ui/Card.tsx
 *
 * White (surface-colored), rounded-3xl card with a subtle shadow.
 * Pass className to override padding or add additional utility classes.
 *
 * @example
 * <Card className="p-6">...</Card>
 * <Card as="section" aria-label="Recent lessons" className="p-6">...</Card>
 */
import { type ElementType, type ReactNode, type HTMLAttributes } from "react";
import clsx from "clsx";

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  children: ReactNode;
  className?: string;
}

export default function Card({
  as: Tag = "div",
  children,
  className,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={clsx(
        "bg-surface rounded-3xl shadow-card",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
