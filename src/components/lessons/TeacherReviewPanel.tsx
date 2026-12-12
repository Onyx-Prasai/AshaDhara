/**
 * src/components/lessons/TeacherReviewPanel.tsx
 *
 * Teacher review area at the top of /lessons/[id]:
 *   - Clear "AI-generated, please review" badge
 *   - "Generate accessible versions" button when none exist yet
 *   - Per-part Edit (inline form + Save/Cancel) and Reject & regenerate buttons
 */
"use client";

import { useState } from "react";
import { Button, Card, Badge, Heading } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { EasyReadData } from "./ReadMode";
import type { ListenData } from "./ListenMode";
import type { VisualData } from "./SeeMode";
import type { QuizData } from "./PracticeMode";

export interface TeacherPlanData {
  objectives: string[];
  activity: string;
  discussion_questions: string[];
  assessment_tip: string;
}

export interface MaterialsMap {
  easy_read?: EasyReadData;
  listen?: ListenData;
  visual?: VisualData;
  quiz?: QuizData;
  teacher_plan?: TeacherPlanData;
}

type MaterialKey = keyof MaterialsMap;
type GeneratePart = "simplify" | "visual_quiz" | "teacher_plan";

interface TeacherReviewPanelProps {
  lessonId: number;
  materials: MaterialsMap;
  originalText?: string;
  lessonLanguage?: string;
  onMaterialsUpdated: () => Promise<void>;
}

const PART_META: {
  key: MaterialKey;
  label: string;
  genPart: GeneratePart;
}[] = [
  { key: "easy_read", label: "Easy Read", genPart: "simplify" },
  { key: "listen", label: "Listen Script", genPart: "simplify" },
  { key: "visual", label: "Visual Steps", genPart: "visual_quiz" },
  { key: "quiz", label: "Practice Quiz", genPart: "visual_quiz" },
  { key: "teacher_plan", label: "Teacher Plan", genPart: "teacher_plan" },
];

export default function TeacherReviewPanel({
  lessonId,
  materials,
  originalText = "",
  lessonLanguage = "en",
  onMaterialsUpdated,
}: TeacherReviewPanelProps) {
  const { announce } = useAnnounce();

  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [genStatus, setGenStatus] = useState("");
  const [regeneratingKey, setRegeneratingKey] = useState<MaterialKey | null>(null);
  const [editingKey, setEditingKey] = useState<MaterialKey | null>(null);
  const [savingKey, setSavingKey] = useState<MaterialKey | null>(null);
  const [error, setError] = useState("");
  const [showReviewList, setShowReviewList] = useState(false);

  // Inline edit buffers
  const [editSummary, setEditSummary] = useState("");
  const [editEasyReadLines, setEditEasyReadLines] = useState("");
  const [editListenScript, setEditListenScript] = useState("");
  const [editJsonDraft, setEditJsonDraft] = useState("");

  // Nepali check panel state
  const [nepaliFixing, setNepaliFixing] = useState(false);
  const [nepaliDraft, setNepaliDraft] = useState("");
  const [savingNepali, setSavingNepali] = useState(false);

  const isNepaliMaterial =
    materials.easy_read?.language === "ne" || lessonLanguage === "ne";

  async function handleApproveNepali() {
    if (!materials.easy_read) return;
    setSavingNepali(true);
    try {
      await fetch(`/api/lessons/${lessonId}/materials`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "easy_read",
          content: { ...materials.easy_read, approved: true },
        }),
      });
      await onMaterialsUpdated();
      announce("Nepali explanation marked as approved and saved.");
    } finally {
      setSavingNepali(false);
    }
  }

  async function handleSaveNepaliFix() {
    if (!materials.easy_read) return;
    setSavingNepali(true);
    const lines = nepaliDraft
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      await fetch(`/api/lessons/${lessonId}/materials`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "easy_read",
          content: { ...materials.easy_read, easy_read: lines, approved: true },
        }),
      });
      setNepaliFixing(false);
      await onMaterialsUpdated();
      announce("Updated Nepali explanation saved.");
    } finally {
      setSavingNepali(false);
    }
  }

  const hasAnyMaterials = Object.keys(materials).length > 0;

  async function callGenerate(part: GeneratePart) {
    const res = await fetch(`/api/lessons/${lessonId}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ part }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Could not generate ${part}.`);
    }
    return data;
  }

  async function handleGenerateAll() {
    setError("");
    setIsGeneratingAll(true);
    try {
      setGenStatus("Simplifying lesson text...");
      announce("Simplifying lesson text...");
      await callGenerate("simplify");

      setGenStatus("Making visual steps and quiz...");
      announce("Making visual steps and quiz...");
      await callGenerate("visual_quiz");

      setGenStatus("Preparing teacher plan...");
      announce("Preparing teacher plan...");
      await callGenerate("teacher_plan");

      await onMaterialsUpdated();
      setGenStatus("");
      announce("All accessible versions are ready for your review.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not generate materials.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setIsGeneratingAll(false);
      setGenStatus("");
    }
  }

  async function handleRegeneratePart(key: MaterialKey, genPart: GeneratePart, label: string) {
    setError("");
    setRegeneratingKey(key);
    announce(`Regenerating ${label}...`);
    try {
      await callGenerate(genPart);
      await onMaterialsUpdated();
      announce(`${label} regenerated. Please review the updated version.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Could not regenerate ${label}.`;
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setRegeneratingKey(null);
    }
  }

  function startEdit(key: MaterialKey) {
    setError("");
    setEditingKey(key);

    if (key === "easy_read" && materials.easy_read) {
      setEditSummary(materials.easy_read.summary ?? "");
      setEditEasyReadLines((materials.easy_read.easy_read ?? []).join("\n"));
    } else if (key === "listen" && materials.listen) {
      setEditListenScript(materials.listen.listen_script ?? "");
    } else {
      setEditJsonDraft(JSON.stringify(materials[key] ?? {}, null, 2));
    }
  }

  async function handleSaveEdit(key: MaterialKey, label: string) {
    setError("");
    setSavingKey(key);

    let updatedContent: unknown;
    try {
      if (key === "easy_read") {
        const lines = editEasyReadLines
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        updatedContent = {
          ...(materials.easy_read ?? { key_words: [] }),
          summary: editSummary.trim(),
          easy_read: lines,
        };
      } else if (key === "listen") {
        updatedContent = {
          listen_script: editListenScript.trim(),
        };
      } else {
        updatedContent = JSON.parse(editJsonDraft);
      }
    } catch {
      const msg = "The edited format is not valid JSON. Please check brackets and quotes, then try saving again.";
      setError(msg);
      announce(msg, "assertive");
      setSavingKey(null);
      return;
    }

    try {
      const res = await fetch(`/api/lessons/${lessonId}/materials`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: key, content: updatedContent }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not save edits.");
      }

      await onMaterialsUpdated();
      setEditingKey(null);
      announce(`${label} saved.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not save edits.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <Card as="section" aria-labelledby="teacher-review-heading" className="p-6 space-y-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Heading as="h2" size="sm" id="teacher-review-heading">
            Teacher Review
          </Heading>
          <Badge variant="warning" icon="⚠️">
            AI-generated, please review
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasAnyMaterials && (
            <Button
              type="button"
              variant="primary"
              onClick={handleGenerateAll}
              disabled={isGeneratingAll}
            >
              {isGeneratingAll ? "Generating..." : "Generate accessible versions"}
            </Button>
          )}

          {hasAnyMaterials && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-expanded={showReviewList}
              aria-controls="teacher-review-parts"
              onClick={() => setShowReviewList((v) => !v)}
            >
              {showReviewList ? "Hide review & edit tools" : "Review & edit parts"}
            </Button>
          )}
        </div>
      </div>

      {isGeneratingAll && (
        <p className="text-sm font-medium text-accent" aria-live="polite">
          {genStatus}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium"
        >
          {error}
        </div>
      )}

      {!hasAnyMaterials && !isGeneratingAll && (
        <p className="text-sm text-muted">
          Click &ldquo;Generate accessible versions&rdquo; to create Easy Read, Listen, Visual Steps,
          Practice Quiz, and a Teacher Plan from your lesson text.
        </p>
      )}

      {/* Nepali check side-by-side panel */}
      {isNepaliMaterial && materials.easy_read && (
        <div className="p-4 rounded-2xl bg-background border border-border-soft space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-foreground">Nepali check</h3>
              <Badge variant={materials.easy_read.approved ? "accent" : "warning"}>
                {materials.easy_read.approved
                  ? "✓ Approved"
                  : "AI-generated Nepali. Please check before sharing"}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleApproveNepali}
                disabled={savingNepali}
              >
                ✓ Looks good
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setNepaliDraft((materials.easy_read?.easy_read ?? []).join("\n"));
                  setNepaliFixing((v) => !v);
                }}
              >
                Needs fixing
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-surface border border-border-soft" lang="en">
              <p className="text-xs font-semibold text-muted mb-1">English source</p>
              <p className="text-foreground whitespace-pre-wrap">{originalText}</p>
            </div>
            <div className="p-3 rounded-xl bg-surface border border-border-soft" lang="ne">
              <p className="text-xs font-semibold text-muted mb-1" lang="en">Nepali explanation</p>
              {nepaliFixing ? (
                <div className="space-y-2">
                  <label htmlFor="nepali-fix-textarea" className="sr-only">
                    Edit Nepali sentences
                  </label>
                  <textarea
                    id="nepali-fix-textarea"
                    rows={6}
                    value={nepaliDraft}
                    onChange={(e) => setNepaliDraft(e.target.value)}
                    className="w-full rounded-xl p-2 bg-background text-foreground border border-border text-sm"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleSaveNepaliFix}
                    disabled={savingNepali}
                  >
                    {savingNepali ? "Saving..." : "Save Nepali fix"}
                  </Button>
                </div>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-foreground">
                  {materials.easy_read.easy_read.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {hasAnyMaterials && showReviewList && (
        <div id="teacher-review-parts" className="space-y-4 pt-2 border-t border-border-soft">
          {PART_META.map(({ key, label, genPart }) => {
            const exists = Boolean(materials[key]);
            const isEditing = editingKey === key;
            const isRegen = regeneratingKey === key;

            return (
              <div
                key={key}
                className="p-4 rounded-2xl bg-background border border-border-soft space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">{label}</h3>
                    <Badge variant={exists ? "accent" : "muted"}>
                      {exists ? "Ready" : "Not generated"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {exists && !isEditing && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => startEdit(key)}
                        disabled={isRegen}
                        aria-label={`Edit ${label}`}
                      >
                        Edit
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRegeneratePart(key, genPart, label)}
                      disabled={isRegen || isGeneratingAll}
                      aria-label={`Reject and regenerate ${label}`}
                    >
                      {isRegen ? "Regenerating..." : "Reject and regenerate"}
                    </Button>
                  </div>
                </div>

                {/* Inline edit form */}
                {isEditing && (
                  <div className="space-y-3 pt-2 border-t border-border-soft">
                    {key === "easy_read" && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label htmlFor="edit-er-summary" className="text-xs font-semibold text-foreground">
                            Summary
                          </label>
                          <textarea
                            id="edit-er-summary"
                            rows={2}
                            value={editSummary}
                            onChange={(e) => setEditSummary(e.target.value)}
                            className="w-full rounded-xl p-2.5 bg-surface text-foreground border border-border text-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label htmlFor="edit-er-lines" className="text-xs font-semibold text-foreground">
                            Easy Read sentences (one per line)
                          </label>
                          <textarea
                            id="edit-er-lines"
                            rows={6}
                            value={editEasyReadLines}
                            onChange={(e) => setEditEasyReadLines(e.target.value)}
                            className="w-full rounded-xl p-2.5 bg-surface text-foreground border border-border text-sm"
                          />
                        </div>
                      </>
                    )}

                    {key === "listen" && (
                      <div className="flex flex-col gap-1">
                        <label htmlFor="edit-listen-script" className="text-xs font-semibold text-foreground">
                          Listen script
                        </label>
                        <textarea
                          id="edit-listen-script"
                          rows={5}
                          value={editListenScript}
                          onChange={(e) => setEditListenScript(e.target.value)}
                          className="w-full rounded-xl p-2.5 bg-surface text-foreground border border-border text-sm"
                        />
                      </div>
                    )}

                    {key !== "easy_read" && key !== "listen" && (
                      <div className="flex flex-col gap-1">
                        <label htmlFor={`edit-json-${key}`} className="text-xs font-semibold text-foreground">
                          Edit {label} content (JSON)
                        </label>
                        <textarea
                          id={`edit-json-${key}`}
                          rows={8}
                          value={editJsonDraft}
                          onChange={(e) => setEditJsonDraft(e.target.value)}
                          className="w-full rounded-xl p-2.5 bg-surface text-foreground border border-border text-xs font-mono"
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleSaveEdit(key, label)}
                        disabled={savingKey === key}
                      >
                        {savingKey === key ? "Saving..." : "Save"}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setEditingKey(null)}
                        disabled={savingKey === key}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
