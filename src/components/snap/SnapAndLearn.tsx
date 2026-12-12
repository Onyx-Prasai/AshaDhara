/**
 * src/components/snap/SnapAndLearn.tsx
 *
 * Single-page "Snap & Learn" quick flow:
 *   1. "Take or choose a photo" (accept="image/*", capture="environment") + "Paste text instead"
 *   2. "Learning as" select (teachers) or automatic profile (students)
 *   3. "Output" checkboxes defaulting to student preference:
 *      Read, Listen, See, Practice, Nepali explanation
 *   4. Editable lesson title (saved to My lessons)
 *   5. Big "Make it easy to learn" button
 *   6. Announced pipeline stages:
 *      "Reading your photo..." -> "Checking the text..." -> "Making it simple..." -> "Ready"
 *   7. Browser-only image preprocessing (1600px, grayscale, contrast boost) + Tesseract eng+nep
 *   8. Low-confidence blurry-photo guidance + Check the text editor
 *   9. Redirects directly to /lessons/[id]
 */
"use client";

import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import { Button, Card, Heading, Select, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import { extractTextWithConfidence } from "@/lib/extractText";
import type { StudentRecord, SupportKey } from "@/lib/studentSupports";
import type { UserRole } from "@/lib/auth";

interface SnapAndLearnProps {
  userRole: UserRole;
  lockedStudent: StudentRecord | null;
}

interface OutputChoices {
  read: boolean;
  listen: boolean;
  see: boolean;
  practice: boolean;
  nepali: boolean;
}

function defaultsFromStudent(student: StudentRecord | null): OutputChoices {
  if (!student) {
    return { read: true, listen: false, see: true, practice: true, nepali: false };
  }
  const needs = new Set<SupportKey>(student.needs ?? []);
  const pref = student.preferences?.preferred_mode ?? "read";
  return {
    read: pref === "read" || needs.has("very_short_sentences") || needs.has("word_meanings"),
    listen: pref === "listen" || needs.has("listening"),
    see: pref === "see" || needs.has("pictures_steps"),
    practice: pref === "practice" || true,
    nepali: needs.has("simple_nepali"),
  };
}

export default function SnapAndLearn({
  userRole,
  lockedStudent,
}: SnapAndLearnProps) {
  const router = useRouter();
  const { announce } = useAnnounce();

  const [students, setStudents] = useState<StudentRecord[]>(
    lockedStudent ? [lockedStudent] : []
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    lockedStudent ? String(lockedStudent.id) : ""
  );

  const [outputs, setOutputs] = useState<OutputChoices>(() =>
    defaultsFromStudent(lockedStudent)
  );

  const [title, setTitle] = useState(() => {
    const d = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
    return `Snap Lesson — ${d}`;
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [ocrPsm, setOcrPsm] = useState<"auto" | "single_block">("auto");
  const [ocrThreshold, setOcrThreshold] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [showCheckStep, setShowCheckStep] = useState(false);

  const [stageMessage, setStageMessage] = useState("");
  const [ocrPercent, setOcrPercent] = useState(0);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState("");

  const checkHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (userRole === "student") return;
    fetch("/api/students", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.students)) {
          setStudents(data.students);
        }
      })
      .catch(() => {});
  }, [userRole]);

  function handleStudentChange(nextId: string) {
    setSelectedStudentId(nextId);
    const st = students.find((s) => String(s.id) === nextId) ?? null;
    setOutputs(defaultsFromStudent(st));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError("");
    setConfidence(null);
    setShowCheckStep(false);
  }

  async function submitSnapLesson(finalText: string) {
    setStageMessage("Making it simple...");
    announce("Making it simple...");

    const res = await fetch("/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim() || "Snap Lesson",
        original_text: finalText.trim(),
        outputs,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Could not create lesson.");
    }

    setStageMessage("Ready");
    announce("Ready! Opening your lesson.");
    router.push(`/lessons/${data.id}`);
  }

  async function runOcrWithOptions(lang: "eng+nep" | "nep" | "eng" = "eng+nep") {
    if (!selectedFile) return;
    setIsWorking(true);
    setOcrPercent(0);
    setStageMessage("Reading your photo...");
    announce(`Reading your photo (${lang})...`);

    try {
      const result = await extractTextWithConfidence(
        selectedFile,
        ({ percent }) => setOcrPercent(percent),
        { threshold: ocrThreshold, psm: ocrPsm, lang }
      );

      setExtractedText(result.text);
      setConfidence(result.confidence);
      setStageMessage("Checking the text...");
      announce("Checking the text...");

      const isLowConfidence = result.confidence < 60 || result.text.length < 15;
      if (userRole !== "student" || isLowConfidence || lang !== "eng+nep") {
        setShowCheckStep(true);
        setIsWorking(false);
        if (isLowConfidence) {
          announce(
            "The photo is a bit blurry. Try more light or hold the camera steady, or edit the text below.",
            "assertive"
          );
        } else {
          announce("Please check the text below, then continue.");
        }
        setTimeout(() => checkHeadingRef.current?.focus(), 50);
        return;
      }

      await submitSnapLesson(result.text);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not read that photo. Please try again with good light.";
      setError(msg);
      announce(msg, "assertive");
      setIsWorking(false);
      setStageMessage("");
    }
  }

  async function handleStartPipeline() {
    setError("");

    if (pasteMode) {
      if (extractedText.trim().length < 10) {
        const msg = "Please paste at least a short paragraph of lesson text (10+ characters).";
        setError(msg);
        announce(msg, "assertive");
        return;
      }
      setIsWorking(true);
      try {
        await submitSnapLesson(extractedText);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Could not process lesson.";
        setError(msg);
        announce(msg, "assertive");
        setIsWorking(false);
      }
      return;
    }

    if (!selectedFile) {
      const msg = "Please take or choose a photo of a textbook page first.";
      setError(msg);
      announce(msg, "assertive");
      return;
    }

    await runOcrWithOptions("eng+nep");
  }

  async function handleConfirmCheckedText() {
    setError("");
    if (extractedText.trim().length < 10) {
      const msg = "Please make sure there is at least a short paragraph of text before continuing.";
      setError(msg);
      announce(msg, "assertive");
      return;
    }
    setIsWorking(true);
    try {
      await submitSnapLesson(extractedText);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create lesson.";
      setError(msg);
      announce(msg, "assertive");
      setIsWorking(false);
    }
  }

  const inputBase =
    "w-full rounded-xl px-3.5 py-2.5 bg-surface text-foreground border border-border text-sm min-h-touch placeholder:text-muted";

  return (
    <div className="space-y-6">
      {/* Privacy note (one sentence) */}
      <div
        role="note"
        className="p-4 rounded-2xl bg-accent-soft text-foreground border border-border-soft text-sm font-medium"
      >
        🔒 Your photo stays on your device — it is processed only in your browser and never uploaded to the server.
      </div>

      {/* Photo tips panel */}
      <Card as="section" aria-labelledby="photo-tips-heading" className="p-5 space-y-2">
        <Heading as="h2" size="sm" id="photo-tips-heading">
          Tips for a clear photo
        </Heading>
        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-foreground">
          <li className="p-3 rounded-xl bg-background border border-border-soft">
            📄 <strong>Flat page:</strong> Lay the book flat so words are straight.
          </li>
          <li className="p-3 rounded-xl bg-background border border-border-soft">
            ☀️ <strong>Good light:</strong> Use bright light and avoid shadows.
          </li>
          <li className="p-3 rounded-xl bg-background border border-border-soft">
            1️⃣ <strong>One page:</strong> Capture one page at a time.
          </li>
        </ul>
      </Card>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium"
        >
          {error}
        </div>
      )}

      {/* Main Snap Form */}
      <Card className="p-6 space-y-5">
        {/* a. Photo input or paste toggle */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="snap-photo-input" className="text-base font-bold text-foreground">
              {pasteMode ? "Paste your lesson text" : "Take or choose a photo"}
            </label>

            <div className="flex items-center gap-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setPasteMode((v) => !v);
                  setShowCheckStep(false);
                  setError("");
                }}
                className="text-accent font-semibold underline underline-offset-2 hover:text-accent-hover min-h-touch"
              >
                {pasteMode ? "Use a photo instead" : "Paste text instead"}
              </button>
              {userRole !== "student" && (
                <Link
                  href="/lessons/new"
                  className="text-muted underline underline-offset-2 hover:text-foreground"
                >
                  Full upload form
                </Link>
              )}
            </div>
          </div>

          {!pasteMode ? (
            <div className="space-y-3">
              <input
                id="snap-photo-input"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                disabled={isWorking}
                className={clsx(
                  "block w-full text-sm text-foreground",
                  "file:mr-4 file:py-2.5 file:px-4 file:rounded-full file:border-0",
                  "file:text-sm file:font-semibold file:bg-primary file:text-primary-fg",
                  "hover:file:bg-primary-hover file:cursor-pointer file:min-h-touch",
                  "rounded-xl border border-border p-2 bg-surface"
                )}
              />
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="w-52">
                  <Select
                    id="snap-ocr-psm"
                    label="Page layout"
                    value={ocrPsm}
                    onChange={(e) => setOcrPsm(e.target.value as "auto" | "single_block")}
                  >
                    <option value="auto">Auto (full page)</option>
                    <option value="single_block">Single block of text</option>
                  </Select>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer min-h-touch pt-4 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={ocrThreshold}
                    onChange={(e) => setOcrThreshold(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  High-contrast black &amp; white cleanup
                </label>
              </div>
            </div>
          ) : (
            <textarea
              id="snap-photo-input"
              rows={6}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Paste or type textbook text here..."
              className={clsx(inputBase, "resize-y leading-relaxed")}
            />
          )}
        </div>

        {/* b. Learning as + Editable title */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userRole !== "student" ? (
            <Select
              id="snap-learning-as"
              label="Learning as"
              value={selectedStudentId}
              onChange={(e) => handleStudentChange(e.target.value)}
            >
              <option value="">Default student settings</option>
              {students.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.pseudonym} ({s.preferences?.grade || "Grade 5"})
                </option>
              ))}
            </Select>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-foreground">Learning as</span>
              <div className="p-2.5 rounded-xl bg-accent-soft text-accent text-sm font-semibold min-h-touch flex items-center">
                🎒 {lockedStudent?.pseudonym ?? "Student"} (supports applied automatically)
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="snap-title" className="text-sm font-medium text-foreground">
              Lesson title (saved to My lessons)
            </label>
            <input
              id="snap-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputBase}
            />
          </div>
        </div>

        {/* c. Output checkboxes */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-foreground">
            Output formats to create
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {(
              [
                { key: "read", label: "📖 Read" },
                { key: "listen", label: "🎧 Listen" },
                { key: "see", label: "🖼️ See" },
                { key: "practice", label: "✏️ Practice" },
                { key: "nepali", label: "🇳🇵 Nepali explanation" },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className={clsx(
                  "flex items-center gap-2 px-3.5 py-2 rounded-2xl border cursor-pointer min-h-touch text-sm transition-colors",
                  outputs[opt.key]
                    ? "border-accent bg-accent-soft text-foreground font-semibold"
                    : "border-border bg-surface text-foreground hover:bg-border-soft"
                )}
              >
                <input
                  type="checkbox"
                  checked={outputs[opt.key]}
                  onChange={(e) =>
                    setOutputs((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-accent"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* d. Big CTA button */}
        {!showCheckStep && (
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleStartPipeline}
            disabled={isWorking}
          >
            {isWorking ? stageMessage || "Working..." : "✨ Make it easy to learn"}
          </Button>
        )}

        {/* Pipeline progress */}
        {isWorking && (
          <div className="p-4 rounded-2xl bg-accent-soft space-y-2" role="status">
            <div className="flex items-center justify-between text-sm font-semibold text-foreground">
              <span>{stageMessage}</span>
              {stageMessage === "Reading your photo..." && <span>{ocrPercent}%</span>}
            </div>
            {stageMessage === "Reading your photo..." && (
              <div className="w-full h-2.5 rounded-full bg-surface border border-border overflow-hidden">
                <div
                  className="h-full bg-accent transition-all"
                  style={{ width: `${ocrPercent}%` }}
                />
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Check the text step (teachers always; students when confidence is low) */}
      {showCheckStep && (
        <Card as="section" aria-labelledby="snap-check-heading" className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="snap-check-heading"
              ref={checkHeadingRef}
              tabIndex={-1}
              className="text-xl font-bold text-foreground focus:outline-none"
            >
              Check the text
            </h2>
            {confidence !== null && (
              <Badge variant={confidence < 60 ? "warning" : "accent"}>
                Photo clarity: {confidence}%
              </Badge>
            )}
          </div>

          {confidence !== null && confidence < 60 && (
            <div
              role="note"
              className="p-4 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-sm font-medium"
            >
              ⚠️ The photo is a bit blurry. Try more light or hold the camera steady — or fix any
              words below before continuing.
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="snap-checked-text" className="text-sm font-medium text-foreground">
              Edit text if needed
            </label>
            <textarea
              id="snap-checked-text"
              rows={8}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              className={clsx(inputBase, "resize-y leading-relaxed")}
            />
          </div>

          {selectedFile && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => runOcrWithOptions("nep")}
                disabled={isWorking}
              >
                Try again with Nepali only
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => runOcrWithOptions("eng")}
                disabled={isWorking}
              >
                Try again with English only
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleConfirmCheckedText}
            disabled={isWorking}
          >
            {isWorking ? "Making it simple..." : "Continue & make it easy to learn →"}
          </Button>
        </Card>
      )}
    </div>
  );
}
