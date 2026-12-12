/**
 * src/components/students/IepWorkspace.tsx
 *
 * Interactive IEP Generator & Editor for /students/[id]/iep:
 *   - Permanent banner: "AI-drafted plan. Not a diagnosis. Please review with the family and a special educator."
 *   - Optional lesson topic & goal focus inputs
 *   - Generate / Regenerate button + Print / PDF button
 *   - Clean card layout for all 8 IEP sections
 *   - Every section editable inline (labelled textarea + Save/Cancel)
 *   - Version history list (created_at timestamps)
 *   - Announces progress via useAnnounce() and moves focus to IEP heading on generation
 */
"use client";

import { useState, useEffect, useRef } from "react";
import { Button, Card, Badge, Heading, Select } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { IepPlan, IepHistoryEntry } from "@/lib/iep";

interface LessonOption {
  id: number;
  title: string;
  subject: string;
  grade: string;
}

interface StudentSummary {
  id: number;
  pseudonym: string;
  needs: string[];
  preferences: { grade?: string };
}

type SectionKey = keyof IepPlan;

const SECTION_META: {
  key: SectionKey;
  title: string;
  isArray: boolean;
  hint?: string;
}[] = [
  { key: "strengths", title: "Student Strengths", isArray: true },
  {
    key: "barriers",
    title: "Barriers in the Learning Environment",
    isArray: true,
    hint: "Describes materials, methods, or environment — never the child.",
  },
  { key: "weekly_goal", title: "Weekly Learning Goal", isArray: false },
  { key: "teaching_methods", title: "Teaching Methods", isArray: true },
  { key: "accommodations", title: "Classroom Accommodations", isArray: true },
  {
    key: "how_we_will_measure_progress",
    title: "How We Will Measure Progress",
    isArray: true,
  },
  { key: "family_support_tips", title: "Family Support Tips", isArray: true },
  { key: "review_date_suggestion", title: "Review Date & Next Steps", isArray: false },
];

export default function IepWorkspace({ studentId }: { studentId: number }) {
  const { announce } = useAnnounce();

  const [student, setStudent] = useState<StudentSummary | null>(null);
  const [plan, setPlan] = useState<IepPlan | null>(null);
  const [history, setHistory] = useState<IepHistoryEntry[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);

  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [goalFocus, setGoalFocus] = useState("");

  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  // Inline section editing
  const [editingSection, setEditingSection] = useState<SectionKey | null>(null);
  const [editBuffer, setEditBuffer] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const iepHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    fetch(`/api/students/${studentId}/iep`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.ok) {
          setError(data.error || "Could not load IEP page.");
          return;
        }
        setStudent(data.student);
        setPlan(data.current);
        setHistory(data.history ?? []);
        setLessons(data.lessons ?? []);
      })
      .catch(() => setError("Could not connect to the server."))
      .finally(() => setLoading(false));
  }, [studentId]);

  async function handleGenerate() {
    setError("");
    setIsGenerating(true);
    announce("Drafting individualized education plan. Please wait.");

    try {
      const res = await fetch(`/api/students/${studentId}/iep`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lesson_id: selectedLessonId ? Number(selectedLessonId) : null,
          goal_focus: goalFocus.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not generate IEP.");
      }

      setPlan(data.current);
      setHistory(data.history ?? []);
      setEditingSection(null);
      announce("IEP draft is ready for your review.");

      setTimeout(() => {
        iepHeadingRef.current?.focus();
      }, 60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not generate IEP.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setIsGenerating(false);
    }
  }

  function startEdit(key: SectionKey, isArray: boolean) {
    if (!plan) return;
    setError("");
    setEditingSection(key);
    const val = plan[key];
    setEditBuffer(Array.isArray(val) ? val.join("\n") : String(val));
  }

  async function handleSaveSection(key: SectionKey, title: string, isArray: boolean) {
    if (!plan) return;
    setError("");
    setIsSavingEdit(true);

    const updatedValue = isArray
      ? editBuffer
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      : editBuffer.trim();

    if (
      (isArray && (updatedValue as string[]).length === 0) ||
      (!isArray && !(updatedValue as string))
    ) {
      const msg = `Please enter at least one line for ${title}.`;
      setError(msg);
      announce(msg, "assertive");
      setIsSavingEdit(false);
      return;
    }

    const updatedPlan: IepPlan = {
      ...plan,
      [key]: updatedValue,
    };

    try {
      const res = await fetch(`/api/students/${studentId}/iep`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: updatedPlan }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not save edits.");
      }

      setPlan(data.current);
      setHistory(data.history ?? []);
      setEditingSection(null);
      announce(`${title} saved.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not save edits.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setIsSavingEdit(false);
    }
  }

  if (loading) {
    return (
      <p className="text-muted" role="status">
        Loading student IEP...
      </p>
    );
  }

  if (!student) {
    return (
      <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger">
        {error || "Student not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Heading as="h1" size="xl">
            {student.pseudonym}&rsquo;s Individualized Education Plan (IEP)
          </Heading>
          <p className="text-muted mt-1">
            {student.preferences?.grade || "Grade 5"} · Strengths-based learning support plan
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          className="no-print"
          onClick={() => window.print()}
          disabled={!plan}
        >
          🖨️ Print / Save PDF
        </Button>
      </div>

      {/* Permanent required banner */}
      <div
        role="note"
        className="p-4 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-sm font-semibold"
      >
        ⚠️ AI-drafted plan. Not a diagnosis. Please review with the family and a special educator.
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium no-print"
        >
          {error}
        </div>
      )}

      {/* Generator controls (hidden in print) */}
      <Card as="section" aria-labelledby="iep-gen-heading" className="p-6 space-y-4 no-print">
        <Heading as="h2" size="sm" id="iep-gen-heading">
          Generate or update IEP draft
        </Heading>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            id="iep-lesson-select"
            label="Link to a lesson topic (optional)"
            value={selectedLessonId}
            onChange={(e) => setSelectedLessonId(e.target.value)}
          >
            <option value="">General classroom learning</option>
            {lessons.map((l) => (
              <option key={l.id} value={String(l.id)}>
                {l.title} ({l.subject})
              </option>
            ))}
          </Select>

          <div className="flex flex-col gap-1">
            <label htmlFor="iep-goal-focus" className="text-sm font-medium text-foreground">
              Goal focus (optional)
            </label>
            <input
              id="iep-goal-focus"
              type="text"
              value={goalFocus}
              onChange={(e) => setGoalFocus(e.target.value)}
              placeholder="e.g. Answering comprehension questions with visual steps"
              className="w-full rounded-xl px-3.5 py-2 bg-surface text-foreground border border-border text-sm min-h-touch placeholder:text-muted"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="primary"
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating
              ? "Drafting IEP..."
              : plan
                ? "Regenerate IEP draft"
                : "Generate IEP draft"}
          </Button>
          {isGenerating && (
            <span className="text-sm text-accent font-medium" aria-live="polite">
              Creating strengths-based plan...
            </span>
          )}
        </div>
      </Card>

      {/* IEP Plan Cards */}
      {plan && (
        <section aria-labelledby="iep-plan-heading" className="space-y-4">
          <h2
            id="iep-plan-heading"
            ref={iepHeadingRef}
            tabIndex={-1}
            className="text-2xl font-bold text-foreground focus:outline-none"
          >
            Draft Learning Plan
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SECTION_META.map(({ key, title, isArray, hint }) => {
              const isEditing = editingSection === key;
              const value = plan[key];

              return (
                <Card
                  key={key}
                  as="article"
                  className="p-5 flex flex-col justify-between gap-3 print-avoid-break"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-foreground">{title}</h3>
                        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
                      </div>
                      {!isEditing && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="no-print shrink-0"
                          onClick={() => startEdit(key, isArray)}
                          aria-label={`Edit ${title}`}
                        >
                          Edit
                        </Button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 pt-1 no-print">
                        <label htmlFor={`edit-${key}`} className="text-xs font-semibold text-foreground">
                          {isArray ? `${title} (one item per line)` : title}
                        </label>
                        <textarea
                          id={`edit-${key}`}
                          rows={isArray ? 5 : 3}
                          value={editBuffer}
                          onChange={(e) => setEditBuffer(e.target.value)}
                          className="w-full rounded-xl p-2.5 bg-background text-foreground border border-border text-sm"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleSaveSection(key, title, isArray)}
                            disabled={isSavingEdit}
                          >
                            {isSavingEdit ? "Saving..." : "Save"}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingSection(null)}
                            disabled={isSavingEdit}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : Array.isArray(value) ? (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm text-foreground">
                        {value.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-foreground leading-relaxed">{value}</p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Version history */}
      {history.length > 0 && (
        <Card as="section" aria-labelledby="iep-history-heading" className="p-6 space-y-3 no-print">
          <Heading as="h2" size="sm" id="iep-history-heading">
            Version history
          </Heading>
          <ul role="list" className="divide-y divide-border-soft">
            {history.map((entry, idx) => (
              <li key={entry.created_at + idx} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{entry.label}</p>
                  <p className="text-xs text-muted">
                    <time dateTime={entry.created_at}>
                      {new Date(entry.created_at).toLocaleString()}
                    </time>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {idx === 0 && <Badge variant="accent">Current</Badge>}
                  {idx > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setPlan(entry.plan);
                        announce(`Loaded version from ${new Date(entry.created_at).toLocaleString()}.`);
                        iepHeadingRef.current?.focus();
                      }}
                    >
                      View this version
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
