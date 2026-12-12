/**
 * src/components/lessons/DebugGenerator.tsx
 *
 * Temporary debug UI for Step 4:
 *   - One button: "Generate all"
 *   - Calls simplify → visual_quiz → teacher_plan sequentially
 *   - Announces each stage with useAnnounce()
 *   - Displays raw JSON output + timings in a <pre>
 */
"use client";

import { useState, useEffect } from "react";
import { Button, Card, Heading } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

interface DebugGeneratorProps {
  lessonId: string;
}

export default function DebugGenerator({ lessonId }: DebugGeneratorProps) {
  const { announce } = useAnnounce();

  const [statusText, setStatusText] = useState("Ready to generate.");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState<unknown>(null);

  // Load current lesson + saved materials on mount
  useEffect(() => {
    let active = true;
    fetch(`/api/lessons/${lessonId}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setOutput(data);
      })
      .catch(() => {
        if (active) setError("Could not load lesson details.");
      });
    return () => {
      active = false;
    };
  }, [lessonId]);

  async function runPart(
    part: "simplify" | "visual_quiz" | "teacher_plan",
    stageMessage: string
  ) {
    setStatusText(stageMessage);
    announce(stageMessage);

    const res = await fetch(`/api/lessons/${lessonId}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ part }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Failed generating ${part}`);
    }
    return data;
  }

  async function handleGenerateAll() {
    setIsRunning(true);
    setError("");

    const results: Record<string, unknown> = {};

    try {
      results.simplify = await runPart("simplify", "Simplifying...");
      results.visual_quiz = await runPart(
        "visual_quiz",
        "Making pictures and questions..."
      );
      results.teacher_plan = await runPart(
        "teacher_plan",
        "Preparing teacher plan..."
      );

      // Refresh full lesson + materials from GET /api/lessons/[id]
      const fullRes = await fetch(`/api/lessons/${lessonId}`);
      const fullData = await fullRes.json();

      setOutput({
        timings: {
          simplify_s: (results.simplify as { seconds?: number })?.seconds,
          visual_quiz_s: (results.visual_quiz as { seconds?: number })?.seconds,
          teacher_plan_s: (results.teacher_plan as { seconds?: number })?.seconds,
        },
        generationResults: results,
        savedInDb: fullData,
      });

      setStatusText("Done");
      announce("Done");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Generation failed.";
      setError(msg);
      setStatusText("Stopped because of an error.");
      announce(msg, "assertive");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading as="h2" size="md">
              AI Generation Debug
            </Heading>
            <p className="text-sm text-muted mt-1" aria-live="polite">
              Status: <span className="font-semibold text-foreground">{statusText}</span>
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleGenerateAll}
            disabled={isRunning}
          >
            {isRunning ? "Generating..." : "Generate all"}
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium"
          >
            {error}
          </div>
        )}
      </Card>

      <Card className="p-6 space-y-3">
        <Heading as="h2" size="sm">
          Raw JSON Output
        </Heading>
        <pre
          tabIndex={0}
          aria-label="Raw JSON output from AI generation"
          className="p-4 rounded-2xl bg-background border border-border-soft text-xs text-foreground overflow-x-auto max-h-[600px] leading-relaxed"
        >
          {output ? JSON.stringify(output, null, 2) : "Loading..."}
        </pre>
      </Card>
    </div>
  );
}
