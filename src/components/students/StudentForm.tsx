/**
 * src/components/students/StudentForm.tsx
 *
 * Accessible create/edit form for student learning profiles.
 *   - Pseudonym or first name only (with privacy hint)
 *   - Class/grade
 *   - 10 learning supports as checkboxes in <fieldset><legend>What helps this student learn?</legend>
 *   - Strengths, current challenge, preferred mode, teacher notes
 *   - Explicit non-diagnosis notice
 *   - Delete student button with native <dialog> confirmation on edit
 */
"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Button, Card, Heading, Select } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import {
  LEARNING_SUPPORTS,
  type PreferredMode,
  type SupportKey,
  type StudentRecord,
} from "@/lib/studentSupports";

interface StudentFormProps {
  mode: "create" | "edit";
  initialStudent?: StudentRecord;
}

interface FieldErrors {
  pseudonym?: string;
  grade?: string;
}

export default function StudentForm({ mode, initialStudent }: StudentFormProps) {
  const router = useRouter();
  const { announce } = useAnnounce();

  const [pseudonym, setPseudonym] = useState(initialStudent?.pseudonym ?? "");
  const [grade, setGrade] = useState(
    initialStudent?.preferences?.grade ?? initialStudent?.class_name ?? "Grade 5"
  );
  const [needs, setNeeds] = useState<SupportKey[]>(initialStudent?.needs ?? []);
  const [preferredMode, setPreferredMode] = useState<PreferredMode>(
    initialStudent?.preferences?.preferred_mode ?? "read"
  );
  const [strengths, setStrengths] = useState(
    initialStudent?.preferences?.strengths ?? ""
  );
  const [currentChallenge, setCurrentChallenge] = useState(
    initialStudent?.preferences?.current_challenge ?? ""
  );
  const [teacherNotes, setTeacherNotes] = useState(
    initialStudent?.preferences?.teacher_notes ?? ""
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const pseudonymRef = useRef<HTMLInputElement>(null);
  const gradeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteDialogOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [deleteDialogOpen]);

  function toggleSupport(key: SupportKey) {
    setNeeds((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!pseudonym.trim()) {
      next.pseudonym = "Please enter a pseudonym or first name only.";
    }
    if (!grade.trim()) {
      next.grade = "Please enter a class or grade, such as Grade 5.";
    }
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const vErrors = validate();
    if (Object.keys(vErrors).length > 0) {
      setErrors(vErrors);
      announce("Please fix the highlighted fields before saving.", "assertive");
      if (vErrors.pseudonym) pseudonymRef.current?.focus();
      else if (vErrors.grade) gradeRef.current?.focus();
      return;
    }

    setIsSaving(true);
    announce("Saving student profile...");

    const payload = {
      pseudonym: pseudonym.trim(),
      grade: grade.trim(),
      needs,
      preferred_mode: preferredMode,
      strengths: strengths.trim(),
      current_challenge: currentChallenge.trim(),
      teacher_notes: teacherNotes.trim(),
    };

    try {
      const url =
        mode === "create"
          ? "/api/students"
          : `/api/students/${initialStudent?.id}`;
      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        const msg = data.error || "Could not save student profile.";
        setFormError(msg);
        announce(msg, "assertive");
        setIsSaving(false);
        return;
      }

      announce("Student profile saved.");
      router.push("/students");
      router.refresh();
    } catch {
      const msg = "Could not connect to the server. Please try again.";
      setFormError(msg);
      announce(msg, "assertive");
      setIsSaving(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!initialStudent?.id) return;
    setIsDeleting(true);
    announce("Removing student profile...");

    try {
      const res = await fetch(`/api/students/${initialStudent.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not delete student.");
      }
      setDeleteDialogOpen(false);
      announce(`${pseudonym} has been removed.`);
      router.push("/students");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not delete student.";
      setFormError(msg);
      announce(msg, "assertive");
      setDeleteDialogOpen(false);
      setIsDeleting(false);
    }
  }

  const inputBase =
    "w-full rounded-xl px-3.5 py-2.5 bg-surface text-foreground border border-border text-sm min-h-touch placeholder:text-muted";

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Non-diagnosis assurance banner */}
        <div
          role="note"
          className="p-4 rounded-2xl bg-accent-soft text-foreground border border-border-soft text-sm font-medium"
        >
          🌿 AashaDhara does not diagnose. These are learning supports chosen by the teacher with the family.
        </div>

        {formError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium"
          >
            {formError}
          </div>
        )}

        {/* Basic details */}
        <Card as="section" aria-labelledby="student-basic-heading" className="p-6 space-y-5">
          <Heading as="h2" size="md" id="student-basic-heading">
            1. Student details
          </Heading>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="student-pseudonym" className="text-sm font-medium text-foreground">
                Pseudonym or first name only{" "}
                <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <input
                ref={pseudonymRef}
                id="student-pseudonym"
                type="text"
                required
                value={pseudonym}
                onChange={(e) => {
                  setPseudonym(e.target.value);
                  setErrors((prev) => ({ ...prev, pseudonym: undefined }));
                }}
                placeholder="e.g. Aarav"
                aria-invalid={!!errors.pseudonym}
                aria-describedby={
                  errors.pseudonym ? "student-pseudonym-error" : "student-pseudonym-hint"
                }
                className={clsx(inputBase, errors.pseudonym && "border-danger")}
              />
              <p id="student-pseudonym-hint" className="text-xs text-muted">
                Do not enter full names or personal details.
              </p>
              {errors.pseudonym && (
                <p id="student-pseudonym-error" role="alert" className="text-sm text-danger font-medium">
                  {errors.pseudonym}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="student-grade" className="text-sm font-medium text-foreground">
                Class or grade{" "}
                <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <input
                ref={gradeRef}
                id="student-grade"
                type="text"
                required
                value={grade}
                onChange={(e) => {
                  setGrade(e.target.value);
                  setErrors((prev) => ({ ...prev, grade: undefined }));
                }}
                placeholder="e.g. Grade 5"
                aria-invalid={!!errors.grade}
                aria-describedby={errors.grade ? "student-grade-error" : undefined}
                className={clsx(inputBase, errors.grade && "border-danger")}
              />
              {errors.grade && (
                <p id="student-grade-error" role="alert" className="text-sm text-danger font-medium">
                  {errors.grade}
                </p>
              )}
            </div>

            <div className="max-w-xs">
              <Select
                id="student-preferred-mode"
                label="Preferred learning mode"
                value={preferredMode}
                onChange={(e) => setPreferredMode(e.target.value as PreferredMode)}
              >
                <option value="read">📖 Read (Easy Read)</option>
                <option value="listen">🎧 Listen (Audio)</option>
                <option value="see">🖼️ See (Visual steps)</option>
                <option value="practice">✏️ Practice (Quiz)</option>
              </Select>
            </div>
          </div>
        </Card>

        {/* Learning supports checkboxes */}
        <Card as="section" aria-labelledby="student-supports-heading" className="p-6 space-y-4">
          <Heading as="h2" size="md" id="student-supports-heading">
            2. Learning supports
          </Heading>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-foreground">
              What helps this student learn?
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEARNING_SUPPORTS.map((sup) => {
                const checked = needs.includes(sup.key);
                return (
                  <label
                    key={sup.key}
                    className={clsx(
                      "flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer min-h-touch transition-colors",
                      checked
                        ? "border-accent bg-accent-soft text-foreground font-semibold"
                        : "border-border bg-surface text-foreground hover:bg-border-soft"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSupport(sup.key)}
                      className="h-4 w-4 accent-accent shrink-0"
                    />
                    <span aria-hidden="true">{sup.icon}</span>
                    <span className="text-sm">{sup.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Card>

        {/* Optional reflections */}
        <Card as="section" aria-labelledby="student-notes-heading" className="p-6 space-y-4">
          <Heading as="h2" size="md" id="student-notes-heading">
            3. Strengths and teacher notes (optional)
          </Heading>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="student-strengths" className="text-sm font-medium text-foreground">
              Strengths
            </label>
            <input
              id="student-strengths"
              type="text"
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              placeholder="e.g. Curious, enjoys drawing and hands-on activities"
              className={inputBase}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="student-challenge" className="text-sm font-medium text-foreground">
              Current challenge
            </label>
            <input
              id="student-challenge"
              type="text"
              value={currentChallenge}
              onChange={(e) => setCurrentChallenge(e.target.value)}
              placeholder="e.g. Long blocks of small text feel tiring"
              className={inputBase}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="student-teacher-notes" className="text-sm font-medium text-foreground">
              Teacher notes
            </label>
            <textarea
              id="student-teacher-notes"
              rows={3}
              value={teacherNotes}
              onChange={(e) => setTeacherNotes(e.target.value)}
              placeholder="Any helpful classroom reminders..."
              className={clsx(inputBase, "resize-y")}
            />
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {mode === "edit" ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => setDeleteDialogOpen(true)}
              disabled={isSaving || isDeleting}
            >
              Delete student
            </Button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push("/students")}
              disabled={isSaving || isDeleting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : mode === "create"
                  ? "Save student profile"
                  : "Save changes"}
            </Button>
          </div>
        </div>
      </form>

      {/* Delete confirmation dialog */}
      <dialog
        ref={deleteDialogRef}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="delete-student-title"
        aria-describedby="delete-student-desc"
        className="p-0"
      >
        <div className="p-6 space-y-4">
          <h2 id="delete-student-title" className="text-xl font-bold text-foreground">
            Remove {pseudonym || "this student"}?
          </h2>
          <p id="delete-student-desc" className="text-sm text-muted leading-relaxed">
            Removing this student profile will permanently delete their learning preferences,
            IEP drafts, and saved practice progress from the database. This cannot be undone.
          </p>
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleDeleteConfirmed}
              disabled={isDeleting}
            >
              {isDeleting ? "Removing..." : "Yes, delete student"}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
