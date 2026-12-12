/**
 * src/components/lessons/PracticeMode.tsx
 *
 * PRACTICE mode:
 *   - One question at a time with real <input type="radio"> buttons
 *   - Check answer button (no timers)
 *   - Hint button
 *   - Kind feedback text with an icon (never color alone)
 *   - On correct: announce feedback, allow Next question
 *   - On wrong: announce retry text and keep focus on the question
 *   - At end: gentle summary ("You understood X of Y steps today"),
 *     move focus to summary heading, and POST to /api/progress
 */
"use client";

import { useState, useRef, useEffect, type RefObject } from "react";
import clsx from "clsx";
import { Button, Card, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  hint: string;
  kind_feedback_correct: string;
  kind_feedback_retry: string;
}

export interface QuizData {
  quiz: QuizQuestion[];
  grounding_warning?: string | null;
}

interface PracticeModeProps {
  lessonId: number;
  studentId?: number | null;
  headingRef: RefObject<HTMLHeadingElement>;
  data: QuizData | null;
  calmMode?: boolean;
  onQuestionAnswered?: () => void;
}

export default function PracticeMode({
  lessonId,
  studentId = null,
  headingRef,
  data,
  calmMode = false,
  onQuestionAnswered,
}: PracticeModeProps) {
  const { announce } = useAnnounce();

  const questions = data?.quiz ?? [];
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [feedback, setFeedback] = useState<{
    type: "correct" | "retry";
    text: string;
  } | null>(null);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [hadWrongAttemptOnCurrent, setHadWrongAttemptOnCurrent] = useState(false);
  const [finished, setFinished] = useState(false);
  const [progressSaved, setProgressSaved] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState("");

  const questionLegendRef = useRef<HTMLLegendElement>(null);
  const summaryHeadingRef = useRef<HTMLHeadingElement>(null);

  const currentQ = questions[qIndex];
  const autoSaveKey = `aashadhara-quiz-${lessonId}`;

  // Restore auto-saved quiz progress on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(autoSaveKey);
      if (raw) {
        const saved = JSON.parse(raw) as {
          qIndex?: number;
          firstTryCorrectCount?: number;
          hintsUsed?: number;
        };
        if (
          typeof saved.qIndex === "number" &&
          saved.qIndex > 0 &&
          saved.qIndex < questions.length
        ) {
          setQIndex(saved.qIndex);
          setFirstTryCorrectCount(saved.firstTryCorrectCount ?? 0);
          setHintsUsed(saved.hintsUsed ?? 0);
        }
      }
    } catch {
      // ignore
    }
  }, [autoSaveKey, questions.length]);

  // Auto-save quiz progress
  useEffect(() => {
    if (finished) {
      try {
        localStorage.removeItem(autoSaveKey);
      } catch {/* ignore */}
      return;
    }
    try {
      localStorage.setItem(
        autoSaveKey,
        JSON.stringify({ qIndex, firstTryCorrectCount, hintsUsed })
      );
    } catch {/* ignore */}
  }, [autoSaveKey, qIndex, firstTryCorrectCount, hintsUsed, finished]);

  function handleVoiceAnswer() {
    if (!currentQ) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      const msg = "Voice answers are not supported in this browser. Please use keyboard or click.";
      setVoiceNotice(msg);
      announce(msg, "assertive");
      return;
    }

    setVoiceNotice("");
    setVoiceListening(true);
    announce("Listening for your answer...");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SpeechRec as any)();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const spoken = String(event.results[0]?.[0]?.transcript ?? "").toLowerCase().trim();
      setVoiceListening(false);
      if (!spoken) return;

      const matchedIdx = currentQ.options.findIndex((opt, idx) => {
        const optLower = opt.toLowerCase();
        return (
          spoken.includes(optLower) ||
          optLower.includes(spoken) ||
          spoken.includes(String(idx + 1)) ||
          (idx === 0 && spoken.includes("first")) ||
          (idx === 1 && spoken.includes("second")) ||
          (idx === 2 && spoken.includes("third"))
        );
      });

      if (matchedIdx >= 0) {
        setSelectedOption(matchedIdx);
        setFeedback(null);
        announce(`Selected option ${matchedIdx + 1}: ${currentQ.options[matchedIdx]}`);
      } else {
        setVoiceNotice(`Heard "${spoken}". Please pick an option using keyboard or click.`);
        announce(`Heard ${spoken}, no matching option found.`);
      }
    };

    rec.onerror = () => {
      setVoiceListening(false);
      setVoiceNotice("Could not hear clearly. Please use keyboard or click.");
    };

    rec.onend = () => setVoiceListening(false);
    rec.start();
  }

  function handleShowHint() {
    if (!showHint) {
      setShowHint(true);
      setHintsUsed((h) => h + 1);
      if (currentQ) {
        announce(`Hint: ${currentQ.hint}`);
      }
    }
  }

  function handleCheckAnswer() {
    if (!currentQ) return;
    if (selectedOption === null) {
      const msg = "Please pick an answer option first.";
      setFeedback({ type: "retry", text: msg });
      announce(msg, "assertive");
      questionLegendRef.current?.focus();
      return;
    }

    if (selectedOption === currentQ.correct_index) {
      if (!hadWrongAttemptOnCurrent) {
        setFirstTryCorrectCount((c) => c + 1);
      }
      setFeedback({
        type: "correct",
        text: currentQ.kind_feedback_correct,
      });
      announce(currentQ.kind_feedback_correct);
      onQuestionAnswered?.();
    } else {
      setHadWrongAttemptOnCurrent(true);
      setFeedback({
        type: "retry",
        text: currentQ.kind_feedback_retry,
      });
      announce(currentQ.kind_feedback_retry);
      // Keep focus on the question so the student can pick again easily
      questionLegendRef.current?.focus();
    }
  }

  async function handleNextQuestion() {
    if (qIndex < questions.length - 1) {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
      setShowHint(false);
      setFeedback(null);
      setHadWrongAttemptOnCurrent(false);
      setTimeout(() => {
        questionLegendRef.current?.focus();
      }, 40);
    } else {
      // Finished quiz!
      setFinished(true);
      const total = questions.length;
      const understood = firstTryCorrectCount;
      const scorePct = total > 0 ? Math.round((understood / total) * 100) : 100;

      announce(
        `Practice complete! You understood ${understood} of ${total} steps today.`
      );
      setTimeout(() => {
        summaryHeadingRef.current?.focus();
      }, 50);

      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: studentId,
            lesson_id: lessonId,
            mode: "quiz",
            score: scorePct,
            hints_used: hintsUsed,
          }),
        });
        if (res.ok) {
          setProgressSaved(true);
        }
      } catch {
        // Non-blocking — student still sees their summary
      }
    }
  }

  function handleRestart() {
    setQIndex(0);
    setSelectedOption(null);
    setShowHint(false);
    setHintsUsed(0);
    setFeedback(null);
    setFirstTryCorrectCount(0);
    setHadWrongAttemptOnCurrent(false);
    setFinished(false);
    setProgressSaved(false);
    setTimeout(() => {
      questionLegendRef.current?.focus();
    }, 40);
  }

  return (
    <Card as="section" aria-labelledby="mode-practice-heading" className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="mode-practice-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-foreground focus:outline-none"
        >
          Practice — Quiz
        </h2>
        {questions.length > 0 && !finished && (
          <Badge variant="accent" icon="✏️">
            Question {qIndex + 1} of {questions.length}
          </Badge>
        )}
      </div>

      {data?.grounding_warning && (
        <div
          role="note"
          className="p-3.5 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-sm"
        >
          ⚠️ Teacher note: {data.grounding_warning}
        </div>
      )}

      {questions.length === 0 ? (
        <p className="text-muted">
          Practice questions have not been generated yet. Ask your teacher to generate accessible versions.
        </p>
      ) : finished ? (
        <div className="p-6 rounded-3xl bg-accent-soft space-y-4 text-center">
          <h3
            ref={summaryHeadingRef}
            tabIndex={-1}
            className="text-2xl font-bold text-foreground focus:outline-none"
          >
            {!calmMode && <span aria-hidden="true">🎉 </span>}
            You understood {firstTryCorrectCount} of {questions.length} steps today!
          </h3>
          <p className="text-base text-foreground">
            Hints used: <span className="font-semibold">{hintsUsed}</span>. Every step you practice helps your learning grow.
          </p>
          {progressSaved && (
            <p className="text-xs text-accent font-semibold">
              ✓ Your progress has been saved for your teacher.
            </p>
          )}
          <div className="pt-2">
            <Button type="button" variant="primary" onClick={handleRestart}>
              Practice again
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <fieldset className="space-y-4">
            <legend
              ref={questionLegendRef}
              tabIndex={-1}
              className="text-xl font-semibold text-foreground focus:outline-none"
            >
              {currentQ.question}
            </legend>

            <div className="space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                return (
                  <label
                    key={idx}
                    className={clsx(
                      "flex items-center gap-3 p-4 rounded-2xl border cursor-pointer min-h-touch transition-colors",
                      isSelected
                        ? "border-accent bg-accent-soft text-foreground font-semibold"
                        : "border-border bg-background text-foreground hover:bg-border-soft"
                    )}
                  >
                    <input
                      type="radio"
                      name={`quiz-q-${qIndex}`}
                      value={idx}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedOption(idx);
                        setFeedback(null);
                      }}
                      className="h-4 w-4 accent-accent shrink-0"
                    />
                    <span className="text-base">{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Hint box */}
          {showHint && (
            <div
              id={`quiz-hint-${qIndex}`}
              className="p-4 rounded-2xl bg-border-soft text-foreground text-sm"
            >
              <span className="font-semibold">💡 Hint: </span>
              {currentQ.hint}
            </div>
          )}

          {/* Feedback banner — icon + text, never color alone */}
          {feedback && (
            <div
              role="status"
              className={clsx(
                "p-4 rounded-2xl border text-base font-medium flex items-start gap-2.5",
                feedback.type === "correct"
                  ? "bg-accent-soft text-accent border-accent"
                  : "bg-amber-100 text-amber-900 border-amber-400"
              )}
            >
              <span aria-hidden="true" className="text-lg">
                {feedback.type === "correct" ? "✓" : "💡"}
              </span>
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {feedback?.type !== "correct" ? (
              <Button
                type="button"
                variant="primary"
                onClick={handleCheckAnswer}
              >
                Check answer
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={handleNextQuestion}
              >
                {qIndex < questions.length - 1
                  ? "Next question →"
                  : "See summary →"}
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              aria-expanded={showHint}
              aria-controls={`quiz-hint-${qIndex}`}
              onClick={handleShowHint}
            >
              💡 Hint
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleVoiceAnswer}
              disabled={voiceListening}
            >
              {voiceListening ? "🎙️ Listening..." : "🎙️ Answer by voice"}
            </Button>
          </div>

          {voiceNotice && (
            <p role="status" className="text-xs text-muted">
              {voiceNotice}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
