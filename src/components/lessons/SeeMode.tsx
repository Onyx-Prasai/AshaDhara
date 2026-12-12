/**
 * src/components/lessons/SeeMode.tsx
 *
 * SEE mode:
 *   - Numbered step cards, one step at a time
 *   - Big step number, short title, description
 *   - Simple inline-SVG icon chosen from icon_hint (with generic fallback)
 *   - alt_text visible as a text caption
 *   - Previous & Next buttons
 */
"use client";

import { useState, type RefObject } from "react";
import { Button, Card, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

export interface VisualStep {
  step_number: number;
  title: string;
  description: string;
  icon_hint: string;
  alt_text: string;
}

export interface VisualData {
  visual_steps: VisualStep[];
}

interface SeeModeProps {
  headingRef: RefObject<HTMLHeadingElement>;
  data: VisualData | null;
}

function StepIcon({ hint }: { hint: string }) {
  const key = hint.toLowerCase().trim();

  if (key.includes("sun") || key.includes("heat") || key.includes("light")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }

  if (key.includes("cloud") || key.includes("vapor") || key.includes("vapour") || key.includes("steam")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    );
  }

  if (key.includes("rain") || key.includes("drop") || key.includes("water") || key.includes("river") || key.includes("ocean")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    );
  }

  if (key.includes("plant") || key.includes("leaf") || key.includes("tree") || key.includes("seed")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    );
  }

  if (key.includes("earth") || key.includes("globe") || key.includes("world") || key.includes("planet")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    );
  }

  if (key.includes("book") || key.includes("read") || key.includes("note")) {
    return (
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    );
  }

  // Generic fallback shape
  return (
    <svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export default function SeeMode({ headingRef, data }: SeeModeProps) {
  const { announce } = useAnnounce();
  const [stepIdx, setStepIdx] = useState(0);

  const steps = data?.visual_steps ?? [];
  const current = steps[stepIdx];

  function goTo(nextIdx: number) {
    setStepIdx(nextIdx);
    const s = steps[nextIdx];
    if (s) {
      announce(`Step ${nextIdx + 1} of ${steps.length}: ${s.title}`);
    }
  }

  return (
    <Card as="section" aria-labelledby="mode-see-heading" className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="mode-see-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-foreground focus:outline-none"
        >
          See — Visual Steps
        </h2>
        {steps.length > 0 && (
          <Badge variant="accent" icon="🖼️">
            Step {stepIdx + 1} of {steps.length}
          </Badge>
        )}
      </div>

      {!current ? (
        <p className="text-muted">
          Visual steps have not been generated yet. Ask your teacher to generate accessible versions.
        </p>
      ) : (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-background border border-border-soft space-y-5">
            {/* Big number + Title */}
            <div className="flex items-center gap-4">
              <span
                className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent text-accent-fg text-2xl font-bold shrink-0"
                aria-hidden="true"
              >
                {current.step_number ?? stepIdx + 1}
              </span>
              <h3 className="text-xl font-bold text-foreground">
                {current.title}
              </h3>
            </div>

            {/* Illustration + visible alt_text caption */}
            <figure className="flex flex-col items-center text-center gap-3 p-6 rounded-2xl bg-surface border border-border-soft">
              <div className="text-accent">
                <StepIcon hint={current.icon_hint} />
              </div>
              <figcaption className="text-sm text-muted max-w-md">
                {current.alt_text}
              </figcaption>
            </figure>

            {/* Description */}
            <p className="text-lg text-foreground leading-relaxed">
              {current.description}
            </p>
          </div>

          {/* Previous / Next buttons */}
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => goTo(stepIdx - 1)}
              disabled={stepIdx === 0}
            >
              ← Previous
            </Button>

            <span className="text-sm text-muted font-medium">
              {stepIdx + 1} / {steps.length}
            </span>

            <Button
              type="button"
              variant="primary"
              onClick={() => goTo(stepIdx + 1)}
              disabled={stepIdx >= steps.length - 1}
            >
              Next →
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
