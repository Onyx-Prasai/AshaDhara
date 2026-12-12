/**
 * src/components/lessons/NewLessonForm.tsx
 *
 * Accessible lesson upload form:
 *   - Labeled fields: title, subject, grade, language (English/Nepali)
 *   - Real radio buttons for input method: Paste text, Upload PDF, Upload photo
 *   - Normal <input type="file"> (keyboard accessible, no drag-and-drop-only)
 *   - Client-side PDF extraction (pdfjs-dist) and photo OCR (tesseract.js eng+nep)
 *   - Progress announcements via aria-live (useAnnounce)
 *   - Always shows "Check the text" editable textarea before saving
 *   - Friendly validation errors linked with aria-describedby
 */
"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Button, Card, Heading, Select } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import { extractTextFromPdf, extractTextFromImage } from "@/lib/extractText";

type SourceType = "paste" | "pdf" | "photo";
type Language = "en" | "ne";

interface FieldErrors {
  title?: string;
  subject?: string;
  grade?: string;
  language?: string;
  file?: string;
  original_text?: string;
}

export default function NewLessonForm() {
  const router = useRouter();
  const { announce } = useAnnounce();

  // Form fields
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("Grade 5");
  const [language, setLanguage] = useState<Language>("en");
  const [sourceType, setSourceType] = useState<SourceType>("paste");
  const [lessonText, setLessonText] = useState("");

  // Extraction & submission state
  const [selectedFileName, setSelectedFileName] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrPercent, setOcrPercent] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const [extractionDone, setExtractionDone] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs for focus management
  const titleRef = useRef<HTMLInputElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const gradeRef = useRef<HTMLInputElement>(null);
  const checkHeadingRef = useRef<HTMLHeadingElement>(null);
  const checkedTextRef = useRef<HTMLTextAreaElement>(null);
  const lastAnnouncedMilestoneRef = useRef<number>(-1);

  function clearFieldError(field: keyof FieldErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handlePdfChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    clearFieldError("file");
    clearFieldError("original_text");
    setFormError("");
    setSelectedFileName(file.name);
    setExtractionDone(false);

    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      const msg = "Please choose a PDF file (.pdf).";
      setErrors((prev) => ({ ...prev, file: msg }));
      announce(msg, "assertive");
      return;
    }

    setIsExtracting(true);
    setOcrStatus("Reading PDF pages");
    setOcrPercent(0);
    announce("Reading text from your PDF file. Please wait.");

    try {
      const text = await extractTextFromPdf(file);
      if (!text) {
        const msg =
          "No selectable text was found in this PDF. It may be a scanned image — try taking a photo and using Upload photo instead.";
        setErrors((prev) => ({ ...prev, file: msg }));
        announce(msg, "assertive");
        return;
      }

      setLessonText(text);
      setExtractionDone(true);
      announce(
        "Text extracted from PDF. Focus moved to Check the text so you can review and fix any mistakes."
      );
      // Move focus to the Check the text heading
      setTimeout(() => {
        checkHeadingRef.current?.focus();
      }, 60);
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "";
      console.error("[PDF extract]", detail);
      const msg =
        "We could not read that PDF file. Please check that it is not password-protected, or paste the text directly.";
      setErrors((prev) => ({ ...prev, file: msg }));
      announce(msg, "assertive");
    } finally {
      setIsExtracting(false);
      setOcrStatus("");
    }
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    clearFieldError("file");
    clearFieldError("original_text");
    setFormError("");
    setSelectedFileName(file.name);
    setExtractionDone(false);

    if (file.type && !file.type.startsWith("image/")) {
      const msg = "Please choose an image file (for example, JPG or PNG).";
      setErrors((prev) => ({ ...prev, file: msg }));
      announce(msg, "assertive");
      return;
    }

    setIsExtracting(true);
    setOcrPercent(0);
    setOcrStatus("Starting text recognition (English & Nepali)");
    lastAnnouncedMilestoneRef.current = 0;
    announce(
      "Starting text recognition for English and Nepali. First-time Nepali recognition may download language data."
    );

    try {
      const text = await extractTextFromImage(file, ({ status, percent }) => {
        setOcrStatus(status);
        setOcrPercent(percent);

        // Announce every 25% milestone so screen readers stay informed without spam
        const milestone = Math.floor(percent / 25) * 25;
        if (milestone > lastAnnouncedMilestoneRef.current && milestone < 100) {
          lastAnnouncedMilestoneRef.current = milestone;
          announce(`Reading photo: ${milestone} percent complete.`);
        }
      });

      if (!text) {
        const msg =
          "We could not find clear text in that photo. Try a brighter, sharper photo, or type the text below.";
        setErrors((prev) => ({ ...prev, file: msg }));
        announce(msg, "assertive");
        return;
      }

      setLessonText(text);
      setOcrPercent(100);
      setExtractionDone(true);
      announce(
        "Photo text recognition complete. Focus moved to Check the text so you can fix any mistakes."
      );
      setTimeout(() => {
        checkHeadingRef.current?.focus();
      }, 60);
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "";
      console.error("[OCR extract]", detail);
      const msg =
        "We could not read text from that photo. If this is your first time using Nepali OCR, please check your internet connection and try again.";
      setErrors((prev) => ({ ...prev, file: msg }));
      announce(msg, "assertive");
    } finally {
      setIsExtracting(false);
    }
  }

  function validateForm(): FieldErrors {
    const next: FieldErrors = {};

    if (!title.trim()) {
      next.title = "Please enter a lesson title so you can find it later.";
    }
    if (!subject.trim()) {
      next.subject = "Please enter a subject, such as Science or Maths.";
    }
    if (!grade.trim()) {
      next.grade = "Please enter a grade or class level, such as Grade 5.";
    }
    if (lessonText.trim().length < 10) {
      next.original_text =
        "Please add at least a short paragraph of lesson text (10 or more characters) in the Check the text box.";
    }

    return next;
  }

  function focusFirstError(errs: FieldErrors) {
    if (errs.title) {
      titleRef.current?.focus();
    } else if (errs.subject) {
      subjectRef.current?.focus();
    } else if (errs.grade) {
      gradeRef.current?.focus();
    } else if (errs.original_text) {
      checkedTextRef.current?.focus();
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const count = Object.keys(validationErrors).length;
      announce(
        `Could not save lesson. Please fix ${count} ${count === 1 ? "field" : "fields"} marked with errors.`,
        "assertive"
      );
      focusFirstError(validationErrors);
      return;
    }

    setIsSubmitting(true);
    announce("Saving lesson. Please wait.");

    try {
      const res = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          subject: subject.trim(),
          grade: grade.trim(),
          language,
          source_type: sourceType,
          original_text: lessonText.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
          focusFirstError(data.fieldErrors);
        }
        const msg =
          data.error ||
          "We could not save your lesson. Please check your details and try again.";
        setFormError(msg);
        announce(msg, "assertive");
        setIsSubmitting(false);
        return;
      }

      announce("Lesson saved! Opening your lesson page.");
      router.push(`/lessons/${data.id}`);
    } catch {
      const msg =
        "We could not connect to the server to save your lesson. Please check that the app is running and try again.";
      setFormError(msg);
      announce(msg, "assertive");
      setIsSubmitting(false);
    }
  }

  const inputBaseClass =
    "w-full rounded-xl px-3.5 py-2.5 bg-surface text-foreground border border-border text-sm min-h-touch placeholder:text-muted";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Top-level form error banner if server fails */}
      {formError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-medium"
        >
          {formError}
        </div>
      )}

      {/* ── Step 1: Lesson details ───────────────────────────── */}
      <Card as="section" aria-labelledby="lesson-details-heading" className="p-6 space-y-5">
        <Heading as="h2" size="md" id="lesson-details-heading">
          1. Lesson details
        </Heading>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Title */}
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="lesson-title" className="text-sm font-medium text-foreground">
              Lesson title <span className="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              ref={titleRef}
              id="lesson-title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError("title");
              }}
              placeholder="e.g. The Water Cycle"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? "lesson-title-error" : "lesson-title-hint"}
              className={clsx(inputBaseClass, errors.title && "border-danger")}
            />
            <p id="lesson-title-hint" className="text-xs text-muted">
              A short, clear name students and teachers will recognize.
            </p>
            {errors.title && (
              <p id="lesson-title-error" role="alert" className="text-sm text-danger font-medium">
                {errors.title}
              </p>
            )}
          </div>

          {/* Subject */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="lesson-subject" className="text-sm font-medium text-foreground">
              Subject <span className="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              ref={subjectRef}
              id="lesson-subject"
              name="subject"
              type="text"
              required
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                clearFieldError("subject");
              }}
              placeholder="e.g. Science"
              aria-invalid={!!errors.subject}
              aria-describedby={errors.subject ? "lesson-subject-error" : undefined}
              className={clsx(inputBaseClass, errors.subject && "border-danger")}
            />
            {errors.subject && (
              <p id="lesson-subject-error" role="alert" className="text-sm text-danger font-medium">
                {errors.subject}
              </p>
            )}
          </div>

          {/* Grade */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="lesson-grade" className="text-sm font-medium text-foreground">
              Grade or class <span className="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              ref={gradeRef}
              id="lesson-grade"
              name="grade"
              type="text"
              required
              value={grade}
              onChange={(e) => {
                setGrade(e.target.value);
                clearFieldError("grade");
              }}
              placeholder="e.g. Grade 5"
              aria-invalid={!!errors.grade}
              aria-describedby={errors.grade ? "lesson-grade-error" : undefined}
              className={clsx(inputBaseClass, errors.grade && "border-danger")}
            />
            {errors.grade && (
              <p id="lesson-grade-error" role="alert" className="text-sm text-danger font-medium">
                {errors.grade}
              </p>
            )}
          </div>

          {/* Language */}
          <div className="md:col-span-2 max-w-xs">
            <Select
              id="lesson-language"
              label="Lesson language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              error={errors.language}
            >
              <option value="en">English</option>
              <option value="ne">Nepali (नेपाली)</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* ── Step 2: Choose how to add the lesson ────────────── */}
      <Card as="section" aria-labelledby="input-method-heading" className="p-6 space-y-5">
        <Heading as="h2" size="md" id="input-method-heading">
          2. Add lesson content
        </Heading>

        {/* Real radio buttons for input method */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-foreground">
            How would you like to add the lesson?
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  value: "paste",
                  label: "Paste text",
                  desc: "Type or paste lesson text directly",
                },
                {
                  value: "pdf",
                  label: "Upload PDF",
                  desc: "Extract text from a PDF file",
                },
                {
                  value: "photo",
                  label: "Upload photo",
                  desc: "Read text from a textbook photo",
                },
              ] as const
            ).map((opt) => {
              const selected = sourceType === opt.value;
              return (
                <label
                  key={opt.value}
                  className={clsx(
                    "flex items-start gap-3 p-4 rounded-2xl border cursor-pointer min-h-touch transition-colors",
                    selected
                      ? "border-accent bg-accent-soft text-foreground"
                      : "border-border bg-surface text-foreground hover:bg-border-soft"
                  )}
                >
                  <input
                    type="radio"
                    name="source_type"
                    value={opt.value}
                    checked={selected}
                    onChange={() => {
                      setSourceType(opt.value);
                      clearFieldError("file");
                      setExtractionDone(false);
                    }}
                    className="mt-1 h-4 w-4 accent-accent shrink-0"
                  />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="text-xs text-muted mt-0.5">{opt.desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Option A: Paste text */}
        {sourceType === "paste" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="paste-lesson-text" className="text-sm font-medium text-foreground">
              Paste or type your lesson text
            </label>
            <textarea
              id="paste-lesson-text"
              rows={8}
              value={lessonText}
              onChange={(e) => {
                setLessonText(e.target.value);
                clearFieldError("original_text");
              }}
              placeholder="Paste a chapter, paragraph, or notes from your textbook here..."
              aria-describedby="paste-lesson-hint"
              className={clsx(inputBaseClass, "resize-y leading-relaxed")}
            />
            <p id="paste-lesson-hint" className="text-xs text-muted">
              You can review and edit this text in the &ldquo;Check the text&rdquo; step below before saving.
            </p>
          </div>
        )}

        {/* Option B: Upload PDF */}
        {sourceType === "pdf" && (
          <div className="space-y-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pdf-file-input" className="text-sm font-medium text-foreground">
                Choose a PDF file
              </label>
              <input
                id="pdf-file-input"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handlePdfChange}
                disabled={isExtracting}
                aria-invalid={!!errors.file}
                aria-describedby={errors.file ? "file-upload-error" : "pdf-file-hint"}
                className={clsx(
                  "block w-full text-sm text-foreground",
                  "file:mr-4 file:py-2.5 file:px-4 file:rounded-full file:border-0",
                  "file:text-sm file:font-semibold file:bg-primary file:text-primary-fg",
                  "hover:file:bg-primary-hover file:cursor-pointer file:min-h-touch",
                  "rounded-xl border border-border p-2 bg-surface"
                )}
              />
              <p id="pdf-file-hint" className="text-xs text-muted">
                Text is extracted right in your browser. Works best with digital PDFs.
              </p>
              {errors.file && (
                <p id="file-upload-error" role="alert" className="text-sm text-danger font-medium">
                  {errors.file}
                </p>
              )}
            </div>

            {selectedFileName && !errors.file && (
              <p className="text-sm text-foreground">
                Selected file: <span className="font-semibold">{selectedFileName}</span>
              </p>
            )}

            {isExtracting && (
              <div className="p-4 rounded-2xl bg-accent-soft text-foreground text-sm font-medium">
                Reading text from your PDF&hellip;
              </div>
            )}
          </div>
        )}

        {/* Option C: Upload photo */}
        {sourceType === "photo" && (
          <div className="space-y-3">
            {/* Plain-language notice about Nepali language data */}
            <div
              className="p-4 rounded-2xl bg-border-soft text-foreground text-sm"
              role="note"
            >
              <p className="font-semibold">About photo text reading (English &amp; Nepali)</p>
              <p className="text-muted mt-1">
                If this is your first time reading a photo with Nepali text, your browser will
                download Nepali language data (about 15 MB) from the internet. After the first
                time, it is saved in your browser.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="photo-file-input" className="text-sm font-medium text-foreground">
                Choose a photo of a textbook page
              </label>
              <input
                id="photo-file-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                disabled={isExtracting}
                aria-invalid={!!errors.file}
                aria-describedby={errors.file ? "file-upload-error" : "photo-file-hint"}
                className={clsx(
                  "block w-full text-sm text-foreground",
                  "file:mr-4 file:py-2.5 file:px-4 file:rounded-full file:border-0",
                  "file:text-sm file:font-semibold file:bg-primary file:text-primary-fg",
                  "hover:file:bg-primary-hover file:cursor-pointer file:min-h-touch",
                  "rounded-xl border border-border p-2 bg-surface"
                )}
              />
              <p id="photo-file-hint" className="text-xs text-muted">
                Supports JPG, PNG, and other common image formats. Clear, well-lit photos work best.
              </p>
              {errors.file && (
                <p id="file-upload-error" role="alert" className="text-sm text-danger font-medium">
                  {errors.file}
                </p>
              )}
            </div>

            {selectedFileName && !errors.file && (
              <p className="text-sm text-foreground">
                Selected photo: <span className="font-semibold">{selectedFileName}</span>
              </p>
            )}

            {isExtracting && (
              <div className="p-4 rounded-2xl bg-accent-soft space-y-2">
                <div className="flex items-center justify-between text-sm font-medium text-foreground">
                  <span>{ocrStatus || "Reading text from photo..."}</span>
                  <span>{ocrPercent}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={ocrPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Photo text recognition progress"
                  className="w-full h-3 rounded-full bg-surface border border-border overflow-hidden"
                >
                  <div
                    className="h-full bg-accent transition-all"
                    style={{ width: `${ocrPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* ── Step 3: Always show "Check the text" ────────────── */}
      <Card as="section" aria-labelledby="check-text-heading" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="check-text-heading"
            ref={checkHeadingRef}
            tabIndex={-1}
            className="text-xl font-semibold text-foreground focus:outline-none"
          >
            3. Check the text
          </h2>
          {extractionDone && (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-accent-soft text-accent">
              ✓ Text ready to review
            </span>
          )}
        </div>

        <p className="text-sm text-muted">
          Read through the lesson text below and fix any spelling or scanning mistakes before
          saving. Only what is in this box will be used by the AI.
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="checked-lesson-text" className="text-sm font-medium text-foreground">
            Final lesson text <span className="text-danger" aria-hidden="true">*</span>
          </label>
          <textarea
            ref={checkedTextRef}
            id="checked-lesson-text"
            name="original_text"
            rows={10}
            required
            value={lessonText}
            onChange={(e) => {
              setLessonText(e.target.value);
              clearFieldError("original_text");
            }}
            placeholder="Your lesson text will appear here. You can edit any word before saving."
            aria-invalid={!!errors.original_text}
            aria-describedby={
              errors.original_text ? "checked-text-error" : "checked-text-count"
            }
            className={clsx(
              inputBaseClass,
              "resize-y leading-relaxed",
              errors.original_text && "border-danger"
            )}
          />
          <p id="checked-text-count" className="text-xs text-muted">
            {lessonText.trim().length} characters
          </p>
          {errors.original_text && (
            <p id="checked-text-error" role="alert" className="text-sm text-danger font-medium">
              {errors.original_text}
            </p>
          )}
        </div>
      </Card>

      {/* ── Submit bar ──────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push("/")}
          disabled={isSubmitting || isExtracting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting || isExtracting}
        >
          {isSubmitting ? "Saving lesson..." : "Save lesson and continue"}
        </Button>
      </div>
    </form>
  );
}
