/**
 * src/components/KeyboardHelpDialog.tsx
 *
 * Native <dialog> explaining keyboard navigation across AashaDhara.
 * No single-character shortcuts are used anywhere in the app.
 */
"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";

interface KeyboardHelpDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  {
    keys: "Tab / Shift + Tab",
    action: "Move forward or backward between links, buttons, and form fields.",
  },
  {
    keys: "Arrow keys (← → ↑ ↓)",
    action: "Switch between radio options and the 4 learning modes (Read, Listen, See, Practice).",
  },
  {
    keys: "Enter or Space",
    action: "Activate a button, toggle a switch, or open the selected learning mode.",
  },
  {
    keys: "Home / End",
    action: "Jump to the first or last learning mode card in the mode picker.",
  },
  {
    keys: "Esc",
    action: "Close any open dialog (Accessibility Settings, Keyboard Help, or Delete Confirmation).",
  },
];

export default function KeyboardHelpDialog({
  isOpen,
  onClose,
}: KeyboardHelpDialogProps) {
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
      aria-labelledby="keyboard-help-title"
      className="p-0"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-border-soft bg-surface sticky top-0">
        <h2 id="keyboard-help-title" className="text-lg font-bold text-foreground">
          Keyboard Navigation Help
        </h2>
        <button
          type="button"
          onClick={onClose}
          className={clsx(
            "p-2 rounded-lg text-muted hover:bg-border-soft",
            "min-h-touch min-w-touch flex items-center justify-center"
          )}
          aria-label="Close keyboard help"
        >
          ✕
        </button>
      </div>

      <div className="p-6 space-y-4">
        <p className="text-sm text-muted">
          You can use all of AashaDhara with a keyboard only. No single-letter shortcuts are used,
          so screen reader keys never conflict.
        </p>

        <dl className="space-y-3">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="p-3.5 rounded-2xl bg-background border border-border-soft"
            >
              <dt className="text-sm font-bold text-foreground">{item.keys}</dt>
              <dd className="text-sm text-muted mt-1">{item.action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
