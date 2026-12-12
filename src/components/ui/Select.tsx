/**
 * src/components/ui/Select.tsx
 *
 * Accessible native <select> with a custom visual wrapper.
 * Uses a native element for full keyboard + screen reader support.
 *
 * Accessibility:
 *   - <label> always required (use VisuallyHidden if needed)
 *   - Passes id/name to <select> and links label via htmlFor
 *   - Required error message shown with role="alert" (plain language)
 *   - Min 44px height for touch target
 *
 * @example
 * <Select id="language" label="Interface language" value={lang} onChange={e => setLang(e.target.value)}>
 *   <option value="en">English</option>
 *   <option value="ne">नेपाली</option>
 * </Select>
 */
"use client";

import type { SelectHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  /** Set true to visually hide the label (still announced by SR) */
  hideLabel?: boolean;
  error?: string;
  children: ReactNode;
  id: string;
}

export default function Select({
  label,
  hideLabel = false,
  error,
  children,
  id,
  className,
  ...rest
}: SelectProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className={clsx(
          "text-sm font-medium text-foreground",
          hideLabel && "sr-only"
        )}
      >
        {label}
      </label>

      {/* wrapper provides the custom dropdown arrow */}
      <div className="relative">
        <select
          id={id}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={!!error}
          className={clsx(
            // layout & sizing
            "w-full appearance-none rounded-xl pr-9 pl-3 py-2",
            // colours — explicit to pass contrast in all themes
            "bg-surface text-foreground",
            "border border-border",
            // type
            "text-sm min-h-touch",
            // focus handled globally
            "cursor-pointer",
            error && "border-danger",
            className
          )}
          {...rest}
        >
          {children}
        </select>

        {/* Decorative arrow — aria-hidden */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        >
          ▾
        </span>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
