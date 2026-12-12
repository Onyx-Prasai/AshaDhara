/**
 * src/components/ui/Toggle.tsx
 *
 * An accessible toggle switch using <button role="switch">.
 *
 * Accessibility:
 *   - role="switch" + aria-checked convey state to screen readers
 *   - Label is always associated via aria-labelledby
 *   - Min 44 × 44 px touch target on the button
 *   - State also conveyed by text ("On" / "Off") inside sr-only span
 *   - Never relies on color alone — shape of thumb changes position
 *
 * @example
 * <Toggle checked={dyslexicFont} onChange={v => update({ dyslexicFont: v })}
 *   label="Dyslexia-friendly font" id="toggle-dyslexic" />
 */
"use client";

import clsx from "clsx";

interface ToggleProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Visually hide the label text (still read by SR) */
  hideLabel?: boolean;
  description?: string;
}

export default function Toggle({
  id,
  label,
  checked,
  onChange,
  hideLabel = false,
  description,
}: ToggleProps) {
  const labelId = `${id}-label`;
  const descId  = description ? `${id}-desc` : undefined;

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span
          id={labelId}
          className={clsx(
            "text-sm font-medium text-foreground",
            hideLabel && "sr-only"
          )}
        >
          {label}
        </span>
        {description && (
          <span id={descId} className="text-xs text-muted">
            {description}
          </span>
        )}
      </div>

      <button
        id={id}
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        onClick={() => onChange(!checked)}
        className={clsx(
          // track
          "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full",
          "border-2 border-transparent transition-colors min-h-touch min-w-touch",
          "items-center",
          checked
            ? "bg-accent"
            : "bg-border"
        )}
      >
        {/* thumb */}
        <span
          aria-hidden="true"
          className={clsx(
            "pointer-events-none inline-block h-5 w-5 rounded-full",
            "bg-white shadow-sm transition-transform",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
        {/* SR state text */}
        <span className="sr-only">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
