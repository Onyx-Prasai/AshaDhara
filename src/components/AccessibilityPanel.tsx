/**
 * src/components/AccessibilityPanel.tsx
 *
 * Modal dialog for all accessibility & sensory preferences.
 * Native <dialog> for focus trap and Esc close.
 */
"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";
import type { A11ySettings } from "@/hooks/useA11ySettings";
import Toggle from "@/components/ui/Toggle";
import Select from "@/components/ui/Select";
import VisuallyHidden from "@/components/ui/VisuallyHidden";

interface AccessibilityPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: A11ySettings;
  onUpdate: (patch: Partial<A11ySettings>) => void;
}

function RadioGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: T; label: string; desc?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-semibold text-foreground mb-1">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2" role="group">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={clsx(
              "flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer",
              "text-sm border transition-colors min-h-touch",
              value === opt.value
                ? "border-accent bg-accent-soft text-accent font-semibold"
                : "border-border text-foreground hover:bg-border-soft"
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              className="sr-only"
            />
            {opt.label}
            {opt.desc && <VisuallyHidden> — {opt.desc}</VisuallyHidden>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Divider() {
  return <hr className="border-border-soft" aria-hidden="true" />;
}

export default function AccessibilityPanel({
  isOpen,
  onClose,
  settings,
  onUpdate,
}: AccessibilityPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="a11y-panel-title"
      className="p-0"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-border-soft sticky top-0 bg-surface z-10">
        <h2 id="a11y-panel-title" className="text-lg font-bold text-foreground">
          Accessibility Settings
        </h2>
        <button
          onClick={onClose}
          className={clsx(
            "p-2 rounded-lg text-muted hover:bg-border-soft",
            "min-h-touch min-w-touch flex items-center justify-center"
          )}
          aria-label="Close accessibility settings"
        >
          ✕
        </button>
      </div>

      <div className="px-6 py-5 flex flex-col gap-5">
        <RadioGroup<A11ySettings["theme"]>
          legend="Colour theme"
          name="a11y-theme"
          value={settings.theme}
          onChange={(v) => onUpdate({ theme: v })}
          options={[
            { value: "light", label: "☀️ Light" },
            { value: "dark", label: "🌙 Dark" },
            { value: "high-contrast", label: "⬛ High contrast" },
          ]}
        />

        <RadioGroup<A11ySettings["bgTint"]>
          legend="Reading background tint (Light theme)"
          name="a11y-tint"
          value={settings.bgTint}
          onChange={(v) => onUpdate({ bgTint: v })}
          options={[
            { value: "none", label: "Default" },
            { value: "cream", label: "Cream" },
            { value: "blue", label: "Pale blue" },
            { value: "green", label: "Pale green" },
          ]}
        />

        <Divider />

        <RadioGroup<A11ySettings["fontSize"]>
          legend="Text size (up to 200%)"
          name="a11y-fontsize"
          value={settings.fontSize}
          onChange={(v) => onUpdate({ fontSize: v })}
          options={[
            { value: "sm", label: "Small", desc: "14px" },
            { value: "md", label: "Default", desc: "16px" },
            { value: "lg", label: "Large", desc: "20px" },
            { value: "xl", label: "Extra large", desc: "24px" },
          ]}
        />

        <RadioGroup<A11ySettings["lineSpacing"]>
          legend="Line spacing"
          name="a11y-spacing"
          value={settings.lineSpacing}
          onChange={(v) => onUpdate({ lineSpacing: v })}
          options={[
            { value: "normal", label: "Normal" },
            { value: "relaxed", label: "Relaxed" },
            { value: "loose", label: "Loose" },
          ]}
        />

        <RadioGroup<A11ySettings["letterSpacing"]>
          legend="Letter spacing"
          name="a11y-letter-spacing"
          value={settings.letterSpacing}
          onChange={(v) => onUpdate({ letterSpacing: v })}
          options={[
            { value: "normal", label: "Normal" },
            { value: "wide", label: "Wide" },
            { value: "extra", label: "Extra wide" },
          ]}
        />

        <Divider />

        <Toggle
          id="a11y-dyslexic"
          label="Dyslexia-friendly font"
          description="Uses Atkinson Hyperlegible with wider spacing"
          checked={settings.dyslexicFont}
          onChange={(v) => onUpdate({ dyslexicFont: v })}
        />

        <Toggle
          id="a11y-syllable"
          label="Syllable-friendly spacing & shorter lines"
          description="Wider word spacing and max 60 characters per line"
          checked={settings.syllableSpacing}
          onChange={(v) => onUpdate({ syllableSpacing: v })}
        />

        <Toggle
          id="a11y-ruler"
          label="Reading ruler (line focus)"
          description="Highlights one sentence at a time and dims the rest"
          checked={settings.readingRuler}
          onChange={(v) => onUpdate({ readingRuler: v })}
        />

        <Toggle
          id="a11y-word-highlight"
          label="Word-by-word highlight during audio"
          description="Highlights each word as it is spoken in Listen mode"
          checked={settings.wordHighlight}
          onChange={(v) => onUpdate({ wordHighlight: v })}
        />

        <Divider />

        <Toggle
          id="a11y-calm"
          label="Calm mode"
          description="Muted colours, no animations, no celebratory icons"
          checked={settings.calmMode}
          onChange={(v) => onUpdate({ calmMode: v })}
        />

        <Toggle
          id="a11y-motion"
          label="Reduce motion"
          description="Disables animations and transitions"
          checked={settings.reducedMotion}
          onChange={(v) => onUpdate({ reducedMotion: v })}
        />

        <Toggle
          id="a11y-break"
          label="Gentle break reminder"
          description="Optional, never forced, no countdown timers"
          checked={settings.breakReminder}
          onChange={(v) => onUpdate({ breakReminder: v })}
        />

        <Toggle
          id="a11y-large-targets"
          label="Larger click and touch targets"
          description="Makes buttons and inputs taller (56px)"
          checked={settings.largeTargets}
          onChange={(v) => onUpdate({ largeTargets: v })}
        />

        <Toggle
          id="a11y-text-only"
          label="Text-only mode"
          description="Hides decorative icons and images"
          checked={settings.textOnly}
          onChange={(v) => onUpdate({ textOnly: v })}
        />

        <Divider />

        <Select
          id="a11y-language"
          label="Interface language"
          value={settings.language}
          onChange={(e) =>
            onUpdate({ language: e.target.value as A11ySettings["language"] })
          }
        >
          <option value="en">English</option>
          <option value="ne">नेपाली (Nepali)</option>
        </Select>
      </div>

      <div className="px-6 py-4 border-t border-border-soft bg-surface sticky bottom-0">
        <p className="text-xs text-muted">
          Settings are saved automatically for your account.
        </p>
      </div>
    </dialog>
  );
}
