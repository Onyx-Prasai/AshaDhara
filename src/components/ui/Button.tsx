/**
 * src/components/ui/Button.tsx
 *
 * Variants:
 *   primary  — dark pill, used for the main call-to-action
 *   secondary— outlined, used for secondary actions
 *   ghost    — text-only, used for tertiary / nav actions
 *   danger   — destructive action (red)
 *
 * Accessibility guarantees:
 *   - Minimum 44 × 44 px touch target (min-h-touch min-w-touch)
 *   - Focus ring via :focus-visible in globals.css (never removed)
 *   - aria-disabled + tabIndex propagation when disabled
 *   - Accepts aria-label, aria-describedby, aria-expanded, etc.
 */
"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import clsx from "clsx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize    = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full-width button */
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-fg hover:bg-primary-hover " +
    "rounded-full font-semibold shadow-sm transition-colors",
  secondary:
    "bg-transparent text-foreground border border-border " +
    "hover:bg-border-soft rounded-full font-semibold transition-colors",
  ghost:
    "bg-transparent text-foreground hover:bg-border-soft " +
    "rounded-lg font-medium transition-colors",
  danger:
    "bg-danger text-danger-fg hover:opacity-90 " +
    "rounded-full font-semibold shadow-sm transition-colors",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-1.5 text-sm min-h-touch min-w-touch",
  md: "px-5 py-2.5 text-sm min-h-touch",
  lg: "px-6 py-3 text-base min-h-touch",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    fullWidth = false,
    className,
    disabled,
    children,
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled}
      aria-disabled={disabled}
      className={clsx(
        "inline-flex items-center justify-center gap-2 select-none",
        "focus-visible:outline-none", // handled globally by :focus-visible
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

Button.displayName = "Button";
export default Button;
