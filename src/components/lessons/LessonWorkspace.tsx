/**
 * src/components/lessons/LessonWorkspace.tsx
 *
 * Main interactive workspace for /lessons/[id]:
 *   1. Lesson header + "Print lesson" button
 *   2. "Learning as: [student]" profile selector + "Focus mode" toggle
 *   3. Automatic application of student supports (high contrast, Listen/See first,
 *      one-sentence-at-a-time Read, No timers reassurance, Focus mode,
 *      Keyboard-only help + larger focus rings, Simple Nepali generation)
 *   4. TeacherReviewPanel (hidden in Focus mode)
 *   5. Mode picker: 4 cards (Read, Listen, See, Practice) with roving tabindex
 *   6. Active mode panel with focus moved to its <h2> on switch
 *   7. Clean print-only view for Easy Read, Visual Steps, and Quiz
 */
"use client";

import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from "react";
import clsx from "clsx";
import { Button, Badge, Heading, Select, Toggle, Card } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import { t, type UiLanguage } from "@/lib/i18n";
import type { StudentRecord, SupportKey } from "@/lib/studentSupports";
import TeacherReviewPanel, { type MaterialsMap } from "./TeacherReviewPanel";
import ReadMode from "./ReadMode";
import ListenMode from "./ListenMode";
import SeeMode from "./SeeMode";
import PracticeMode from "./PracticeMode";

type LearningMode = "read" | "listen" | "see" | "practice";

interface LessonRecord {
  id: number;
  title: string;
  subject: string;
  grade: string;
  language: string;
  original_text: string;
}

const MODES: {
  id: LearningMode;
  label: string;
  icon: string;
  desc: string;
}[] = [
  { id: "read", label: "Read", icon: "📖", desc: "Short sentences & key words" },
  { id: "listen", label: "Listen", icon: "🎧", desc: "Audio reading & transcript" },
  { id: "see", label: "See", icon: "🖼️", desc: "Step-by-step picture cards" },
  { id: "practice", label: "Practice", icon: "✏️", desc: "Gentle quiz with hints" },
];

export default function LessonWorkspace({
  lessonId,
  userRole = "teacher",
  lockedStudent = null,
}: {
  lessonId: number;
  userRole?: "student" | "teacher" | "admin";
  lockedStudent?: StudentRecord | null;
}) {
  const { announce } = useAnnounce();

  const [lesson, setLesson] = useState<LessonRecord | null>(null);
  const [materials, setMaterials] = useState<MaterialsMap>({});
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [focusMode, setFocusMode] = useState(false);
  const [isGeneratingNepali, setIsGeneratingNepali] = useState(false);
  const [uiLang, setUiLang] = useState<UiLanguage>("en");
  const [a11yPrefs, setA11yPrefs] = useState({
    readingRuler: false,
    wordHighlight: true,
    calmMode: false,
    breakReminder: false,
  });
  const [activityCount, setActivityCount] = useState(0);
  const [breakDismissed, setBreakDismissed] = useState(false);

  useEffect(() => {
    const syncPrefs = () => {
      const attr = document.documentElement.getAttribute("lang");
      setUiLang(attr === "ne" ? "ne" : "en");
      try {
        const raw = localStorage.getItem("aashadhara-a11y");
        if (raw) {
          const parsed = JSON.parse(raw);
          setA11yPrefs({
            readingRuler: Boolean(parsed.readingRuler),
            wordHighlight: parsed.wordHighlight !== false,
            calmMode: Boolean(parsed.calmMode),
            breakReminder: Boolean(parsed.breakReminder),
          });
        }
      } catch {/* ignore */}
    };
    syncPrefs();
    window.addEventListener("aashadhara-a11y-change", syncPrefs);
    return () => window.removeEventListener("aashadhara-a11y-change", syncPrefs);
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [activeMode, setActiveMode] = useState<LearningMode>("read");
  const [focusedModeIdx, setFocusedModeIdx] = useState(0);

  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const modeHeadingRef = useRef<HTMLHeadingElement>(null);

  // Remember baseline html attributes so we can restore them when switching back to default
  const baselineAttrsRef = useRef<{
    theme: string | null;
    fontSize: string | null;
  } | null>(null);

  const fetchLesson = useCallback(async () => {
    try {
      const res = await fetch(`/api/lessons/${lessonId}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLoadError(data.error || "Could not load this lesson.");
        return;
      }
      setLesson(data.lesson);
      setMaterials(data.materials ?? {});
    } catch {
      setLoadError("Could not connect to the server to load this lesson.");
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    fetchLesson();
    if (userRole !== "student") {
      fetch("/api/students", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.ok && Array.isArray(data.students)) {
            setStudents(data.students);
          }
        })
        .catch(() => {});
    } else if (lockedStudent) {
      setStudents([lockedStudent]);
      setSelectedStudentId(String(lockedStudent.id));
    }
  }, [fetchLesson, userRole, lockedStudent]);

  // Capture baseline html attributes once on mount, clean up on unmount
  useEffect(() => {
    const html = document.documentElement;
    baselineAttrsRef.current = {
      theme: html.getAttribute("data-theme"),
      fontSize: html.getAttribute("data-font-size"),
    };
    return () => {
      html.removeAttribute("data-focus-mode");
      html.removeAttribute("data-keyboard-assist");
      if (baselineAttrsRef.current?.theme) {
        html.setAttribute("data-theme", baselineAttrsRef.current.theme);
      }
      if (baselineAttrsRef.current?.fontSize) {
        html.setAttribute("data-font-size", baselineAttrsRef.current.fontSize);
      }
    };
  }, []);

  // Sync Focus mode to <html data-focus-mode="...">
  useEffect(() => {
    const html = document.documentElement;
    if (focusMode) {
      html.setAttribute("data-focus-mode", "true");
    } else {
      html.removeAttribute("data-focus-mode");
    }
  }, [focusMode]);

  // Auto-apply lockedStudent supports on mount for student role
  useEffect(() => {
    if (userRole === "student" && lockedStudent && lesson) {
      handleStudentChange(String(lockedStudent.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRole, lockedStudent?.id, lesson?.id]);
  const activeStudent =
    lockedStudent ??
    students.find((s) => String(s.id) === selectedStudentId) ??
    null;
  const activeSupports = new Set<SupportKey>(activeStudent?.needs ?? []);

  async function handleStudentChange(nextId: string) {
    setSelectedStudentId(nextId);
    const html = document.documentElement;

    const student = students.find((s) => String(s.id) === nextId) ?? null;
    if (!student) {
      // Restore baseline session attributes
      if (baselineAttrsRef.current?.theme) {
        html.setAttribute("data-theme", baselineAttrsRef.current.theme);
      }
      if (baselineAttrsRef.current?.fontSize) {
        html.setAttribute("data-font-size", baselineAttrsRef.current.fontSize);
      }
      html.removeAttribute("data-keyboard-assist");
      setFocusMode(false);
      announce("Switched back to default teacher view.");
      return;
    }

    const supports = new Set<SupportKey>(student.needs ?? []);

    // 1. Large text & high contrast
    if (supports.has("large_high_contrast")) {
      html.setAttribute("data-theme", "high-contrast");
      html.setAttribute("data-font-size", "xl");
    } else {
      if (baselineAttrsRef.current?.theme) {
        html.setAttribute("data-theme", baselineAttrsRef.current.theme);
      }
      if (baselineAttrsRef.current?.fontSize) {
        html.setAttribute("data-font-size", baselineAttrsRef.current.fontSize);
      }
    }

    // 2. Keyboard only -> larger focus rings
    if (supports.has("keyboard_only")) {
      html.setAttribute("data-keyboard-assist", "true");
    } else {
      html.removeAttribute("data-keyboard-assist");
    }

    // 3. Calm screen -> Focus mode
    if (supports.has("calm_screen")) {
      setFocusMode(true);
    }

    // 4. Listening / Pictures / Preferred mode
    let initialMode: LearningMode = student.preferences?.preferred_mode ?? "read";
    if (supports.has("listening")) initialMode = "listen";
    else if (supports.has("pictures_steps")) initialMode = "see";

    const modeIdx = MODES.findIndex((m) => m.id === initialMode);
    if (modeIdx >= 0) {
      setActiveMode(initialMode);
      setFocusedModeIdx(modeIdx);
    }

    announce(
      `Learning as ${student.pseudonym}. Supports applied, opening ${MODES[modeIdx >= 0 ? modeIdx : 0].label} mode.`
    );

    // 5. Simple Nepali -> request a Nepali simplified version if lesson isn't already Nepali
    if (supports.has("simple_nepali") && lesson && lesson.language !== "ne") {
      setIsGeneratingNepali(true);
      announce("Preparing a simple Nepali version for this student...");
      try {
        const res = await fetch(`/api/lessons/${lessonId}/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ part: "simplify", languageOverride: "ne" }),
        });
        if (res.ok) {
          await fetchLesson();
          announce("Simple Nepali version is ready.");
        }
      } catch {
        // Non-blocking fallback
      } finally {
        setIsGeneratingNepali(false);
      }
    }
  }

  function selectMode(mode: LearningMode, index: number) {
    setActiveMode(mode);
    setFocusedModeIdx(index);
    setActivityCount((c) => c + 1);
    try {
      localStorage.setItem(`aashadhara-mode-${lessonId}`, mode);
    } catch {/* ignore */}
    const meta = MODES[index];
    announce(`${meta.label} mode selected.`);
    setTimeout(() => {
      modeHeadingRef.current?.focus();
    }, 40);
  }

  function handleModeKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;

    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIdx = (idx + 1) % MODES.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIdx = (idx - 1 + MODES.length) % MODES.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIdx = MODES.length - 1;
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectMode(MODES[idx].id, idx);
      return;
    }

    if (nextIdx !== null) {
      setFocusedModeIdx(nextIdx);
      cardRefs.current[nextIdx]?.focus();
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6" role="status">
        <p className="text-muted">Loading lesson...</p>
      </div>
    );
  }

  if (loadError || !lesson) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div
          role="alert"
          className="p-5 rounded-2xl bg-danger-soft text-danger border border-danger"
        >
          {loadError || "Lesson not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* ── Top lesson header ──────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4 no-print">
        <div className="space-y-2">
          <Heading as="h1" size="xl">
            {lesson.title}
          </Heading>
          {!focusMode && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="muted">{lesson.subject}</Badge>
              <Badge variant="muted">{lesson.grade}</Badge>
              <Badge variant="accent">
                {lesson.language === "ne" ? "नेपाली (Nepali)" : "English"}
              </Badge>
            </div>
          )}
        </div>

        {!focusMode && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => window.print()}
          >
            🖨️ Print lesson
          </Button>
        )}
      </div>

      {/* ── Learning as + Focus mode bar ───────────────────── */}
      <Card className="p-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {userRole !== "student" ? (
            <div className="w-full sm:w-64">
              <Select
                id="learning-as-select"
                label="Learning as"
                value={selectedStudentId}
                onChange={(e) => handleStudentChange(e.target.value)}
              >
                <option value="">Teacher / Default view</option>
                {students.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.pseudonym} ({s.preferences?.grade || s.class_name || "Student"})
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <p className="text-sm font-semibold text-foreground">
              🎒 Learning as {lockedStudent?.pseudonym ?? "Student"}
            </p>
          )}

          <Toggle
            id="focus-mode-toggle"
            label="Focus mode"
            description="Calm screen — hides sidebar and extra boxes"
            checked={focusMode}
            onChange={(next) => {
              setFocusMode(next);
              announce(next ? "Focus mode turned on." : "Focus mode turned off.");
            }}
          />
        </div>

        {/* Active support reassurances */}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <Badge variant="muted" icon="⏱️">
            No timers — take all the time you need
          </Badge>

          {activeSupports.has("keyboard_only") && (
            <Badge variant="accent" icon="⌨️">
              Keys: Tab (move) · Arrows (pick) · Enter/Space (open) · Esc (close)
            </Badge>
          )}

          {isGeneratingNepali && (
            <Badge variant="warning" icon="🇳🇵">
              Preparing simple Nepali version...
            </Badge>
          )}
        </div>
      </Card>

      {/* ── Teacher review area (hidden in Focus mode & for students) ─────── */}
      {!focusMode && userRole !== "student" && (
        <TeacherReviewPanel
          lessonId={lesson.id}
          materials={materials}
          originalText={lesson.original_text}
          lessonLanguage={lesson.language}
          onMaterialsUpdated={fetchLesson}
        />
      )}

      {/* ── Mode picker (roving tabindex radiogroup) ────────── */}
      <section aria-labelledby="mode-picker-label" className="space-y-3 no-print">
        <p id="mode-picker-label" className="text-sm font-semibold text-foreground">
          Choose how you want to learn
        </p>

        <div
          role="radiogroup"
          aria-labelledby="mode-picker-label"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {MODES.map((m, idx) => {
            const isSelected = activeMode === m.id;
            const isTabStop = focusedModeIdx === idx;
            const modeLabel = t(uiLang, `mode_${m.id}`);

            return (
              <button
                key={m.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isTabStop ? 0 : -1}
                onClick={() => selectMode(m.id, idx)}
                onKeyDown={(e) => handleModeKeyDown(e, idx)}
                className={clsx(
                  "flex flex-col items-start text-left p-5 rounded-3xl border min-h-touch transition-colors",
                  isSelected
                    ? "bg-accent-soft border-accent text-foreground shadow-card"
                    : "bg-surface border-border-soft text-foreground hover:bg-border-soft shadow-sm"
                )}
              >
                <span aria-hidden="true" className="text-3xl mb-2">
                  {m.icon}
                </span>
                <span className="text-lg font-bold">{modeLabel}</span>
                <span className="text-xs text-muted mt-1">{m.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Gentle break reminder (optional, off by default, never forced) ── */}
      {a11yPrefs.breakReminder && activityCount >= 3 && !breakDismissed && (
        <div
          role="note"
          className="p-4 rounded-2xl bg-accent-soft text-foreground border border-border-soft flex flex-wrap items-center justify-between gap-3 no-print"
        >
          <p className="text-sm font-medium">
            🌿 Take a gentle stretch or sip of water whenever you feel ready. No rush!
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setBreakDismissed(true)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* ── Active learning mode ───────────────────────────── */}
      <div className="no-print">
        {activeMode === "read" && (
          <ReadMode
            headingRef={modeHeadingRef}
            data={materials.easy_read ?? null}
            originalText={lesson.original_text}
            oneSentenceAtATime={activeSupports.has("very_short_sentences")}
            lessonLanguage={lesson.language}
            readingRuler={a11yPrefs.readingRuler}
          />
        )}

        {activeMode === "listen" && (
          <ListenMode
            headingRef={modeHeadingRef}
            data={materials.listen ?? null}
            language={activeSupports.has("simple_nepali") ? "ne" : lesson.language}
            wordHighlight={a11yPrefs.wordHighlight}
          />
        )}

        {activeMode === "see" && (
          <SeeMode
            headingRef={modeHeadingRef}
            data={materials.visual ?? null}
          />
        )}

        {activeMode === "practice" && (
          <PracticeMode
            lessonId={lesson.id}
            studentId={activeStudent?.id ?? null}
            headingRef={modeHeadingRef}
            data={materials.quiz ?? null}
            calmMode={a11yPrefs.calmMode}
            onQuestionAnswered={() => setActivityCount((c) => c + 1)}
          />
        )}
      </div>

      {/* ── Clean Print-Only Layout ────────────────────────── */}
      <div className="print-only space-y-6">
        <div className="border-b border-black pb-3">
          <h1 className="text-2xl font-bold">{lesson.title}</h1>
          <p className="text-sm">
            {lesson.subject} · {lesson.grade}
          </p>
        </div>

        {materials.easy_read && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Easy Read</h2>
            <p className="font-medium">{materials.easy_read.summary}</p>
            <ul className="list-disc pl-5 space-y-1">
              {materials.easy_read.easy_read.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {materials.easy_read.key_words?.length > 0 && (
              <div className="pt-2">
                <h3 className="font-bold">Key Words</h3>
                <ul className="list-disc pl-5">
                  {materials.easy_read.key_words.map((kw, i) => (
                    <li key={i}>
                      <strong>{kw.word}:</strong> {kw.simple_meaning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {materials.visual?.visual_steps && (
          <section className="space-y-3 print-page-break">
            <h2 className="text-xl font-bold">Visual Steps</h2>
            <ol className="space-y-3">
              {materials.visual.visual_steps.map((step, i) => (
                <li key={i} className="border border-black p-3 rounded print-avoid-break">
                  <p className="font-bold">
                    Step {step.step_number ?? i + 1}: {step.title}
                  </p>
                  <p>{step.description}</p>
                  <p className="text-xs italic mt-1">Picture description: {step.alt_text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {materials.quiz?.quiz && (
          <section className="space-y-3 print-page-break">
            <h2 className="text-xl font-bold">Practice Quiz</h2>
            <ol className="space-y-4">
              {materials.quiz.quiz.map((q, i) => (
                <li key={i} className="print-avoid-break">
                  <p className="font-semibold">
                    {i + 1}. {q.question}
                  </p>
                  <ul className="pl-5 space-y-1 mt-1">
                    {q.options.map((opt, oi) => (
                      <li key={oi}>☐ {opt}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
