/**
 * src/components/lessons/ReadMode.tsx
 *
 * READ mode:
 *   - Easy Read sentences, one per line, large type
 *   - Reading ruler / line focus (arrow keys or mouse/click, dims other lines)
 *   - Tap or press Enter on any word to see its simple meaning (key_words + glossary) & listen
 *   - Key words list with simple meanings
 *   - "Show original text" (Simple / Original toggle)
 *   - Respects global dyslexia font, syllable spacing, and lang="ne" / "en"
 */
"use client";

import { useState, type RefObject, type KeyboardEvent } from "react";
import clsx from "clsx";
import { Button, Card, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import glossaryData from "../../../data/glossary.json";

export interface EasyReadData {
  summary: string;
  key_words: { word: string; simple_meaning: string }[];
  easy_read: string[];
  warnings?: string[];
  language?: string;
  approved?: boolean;
}

interface ReadModeProps {
  headingRef: RefObject<HTMLHeadingElement>;
  data: EasyReadData | null;
  originalText: string;
  oneSentenceAtATime?: boolean;
  lessonLanguage?: string;
  readingRuler?: boolean;
}

interface WordLookupResult {
  word: string;
  meaning: string;
  nepali?: string;
}

export default function ReadMode({
  headingRef,
  data,
  originalText,
  oneSentenceAtATime = false,
  lessonLanguage = "en",
  readingRuler = false,
}: ReadModeProps) {
  const { announce } = useAnnounce();
  const [showOriginal, setShowOriginal] = useState(false);
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [rulerLine, setRulerLine] = useState(0);
  const [selectedWord, setSelectedWord] = useState<WordLookupResult | null>(null);

  const sentences = data?.easy_read ?? [];
  const safeIdx = Math.min(sentenceIdx, Math.max(0, sentences.length - 1));
  const isNepali = (data?.language ?? lessonLanguage) === "ne";
  const contentLang = isNepali ? "ne" : "en";

  function lookupWord(rawToken: string) {
    const cleaned = rawToken.replace(/[.,!?;:"'()।]/g, "").trim();
    if (!cleaned) return;
    const lower = cleaned.toLowerCase();

    // 1. Check lesson key_words
    const kwMatch = data?.key_words?.find(
      (k) => k.word.toLowerCase() === lower || lower.includes(k.word.toLowerCase())
    );
    if (kwMatch) {
      const res = { word: cleaned, meaning: kwMatch.simple_meaning };
      setSelectedWord(res);
      announce(`${cleaned}: ${kwMatch.simple_meaning}`);
      return;
    }

    // 2. Check data/glossary.json
    const glMatch = glossaryData.find(
      (g) =>
        g.english.toLowerCase() === lower ||
        `${g.english.toLowerCase()}s` === lower ||
        g.nepali.includes(cleaned)
    );
    if (glMatch) {
      const res = {
        word: cleaned,
        meaning: glMatch.simple_meaning_nepali,
        nepali: glMatch.nepali,
      };
      setSelectedWord(res);
      announce(`${cleaned}: ${glMatch.nepali}`);
      return;
    }

    const fallback = {
      word: cleaned,
      meaning: "This word is part of your lesson. Tap Listen to hear how it sounds.",
    };
    setSelectedWord(fallback);
    announce(`Selected word ${cleaned}.`);
  }

  function speakWord(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = isNepali ? "ne-NP" : "en-US";
    window.speechSynthesis.speak(u);
  }

  function handleRulerKey(e: KeyboardEvent<HTMLLIElement>, idx: number) {
    if (!readingRuler) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(sentences.length - 1, idx + 1);
      setRulerLine(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = Math.max(0, idx - 1);
      setRulerLine(prev);
    }
  }

  function renderInteractiveWords(sentence: string) {
    return sentence.split(/(\s+)/).map((part, i) => {
      if (/^\s+$/.test(part)) return part;
      return (
        <button
          key={i}
          type="button"
          onClick={() => lookupWord(part)}
          className="inline hover:bg-accent-soft hover:underline rounded px-0.5 transition-colors text-left"
          aria-label={`Look up word ${part}`}
        >
          {part}
        </button>
      );
    });
  }

  return (
    <Card as="section" aria-labelledby="mode-read-heading" className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="mode-read-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-foreground focus:outline-none"
        >
          Read — Easy Read
        </h2>
        <div className="flex items-center gap-2">
          {readingRuler && (
            <Badge variant="accent">📏 Reading ruler on</Badge>
          )}
          <Badge variant="accent" icon="📖">
            Short sentences
          </Badge>
        </div>
      </div>

      {!data ? (
        <p className="text-muted">
          Easy Read has not been generated yet. Ask your teacher to generate accessible versions.
        </p>
      ) : (
        <>
          {isNepali && !data.approved && (
            <div
              role="note"
              className="p-3 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold"
            >
              ⚠️ AI-generated Nepali. Please check before sharing
            </div>
          )}

          {/* Summary */}
          <div className="p-4 rounded-2xl bg-accent-soft text-foreground" lang="en">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent mb-1">
              In short
            </p>
            <p className="text-lg font-medium">{data.summary}</p>
          </div>

          {/* Word helper card */}
          {selectedWord && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-surface border-2 border-accent flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="text-base font-bold text-foreground">
                  {selectedWord.word}
                  {selectedWord.nepali ? ` — ${selectedWord.nepali}` : ""}
                </p>
                <p className="text-sm text-muted mt-0.5">{selectedWord.meaning}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => speakWord(selectedWord.word)}
                >
                  🔊 Listen
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedWord(null)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}

          {/* Easy Read sentences */}
          <div className="space-y-3" lang={contentLang}>
            <div className="flex flex-wrap items-center justify-between gap-2" lang="en">
              <h3 className="text-lg font-semibold text-foreground">
                The lesson, step by step
              </h3>
              <span className="text-xs text-muted">
                Tap or press Enter on any word for its meaning
              </span>
            </div>

            {oneSentenceAtATime && sentences.length > 0 ? (
              <div className="space-y-4">
                <div className="p-6 rounded-3xl bg-background border border-border-soft text-2xl font-medium text-foreground leading-relaxed">
                  {renderInteractiveWords(sentences[safeIdx])}
                </div>
                <div className="flex items-center justify-between gap-3" lang="en">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setSentenceIdx(Math.max(0, safeIdx - 1))}
                    disabled={safeIdx === 0}
                  >
                    ← Previous sentence
                  </Button>
                  <span className="text-sm text-muted font-medium">
                    Sentence {safeIdx + 1} of {sentences.length}
                  </span>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => setSentenceIdx(Math.min(sentences.length - 1, safeIdx + 1))}
                    disabled={safeIdx >= sentences.length - 1}
                  >
                    Next sentence →
                  </Button>
                </div>
              </div>
            ) : (
              <ul role="list" className="space-y-3">
                {sentences.map((sentence, idx) => {
                  const isFocusedLine = !readingRuler || rulerLine === idx;
                  return (
                    <li
                      key={idx}
                      onMouseEnter={() => readingRuler && setRulerLine(idx)}
                      onFocus={() => readingRuler && setRulerLine(idx)}
                      onKeyDown={(e) => handleRulerKey(e, idx)}
                      className={clsx(
                        "p-3.5 rounded-2xl border text-xl text-foreground transition-opacity",
                        readingRuler && rulerLine === idx
                          ? "bg-accent-soft border-accent font-medium"
                          : "bg-background border-border-soft",
                        readingRuler && !isFocusedLine && "opacity-35"
                      )}
                    >
                      {renderInteractiveWords(sentence)}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Key words */}
          {data.key_words && data.key_words.length > 0 && (
            <div className="space-y-3" lang={contentLang}>
              <h3 className="text-lg font-semibold text-foreground" lang="en">
                Key words
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.key_words.map((kw, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-background border border-border-soft"
                  >
                    <dt className="text-base font-bold text-foreground">
                      {kw.word}
                    </dt>
                    <dd className="text-sm text-muted mt-1">
                      {kw.simple_meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </>
      )}

      {/* Simple / Original toggle */}
      <div className="pt-2 border-t border-border-soft space-y-3">
        <Button
          type="button"
          variant="secondary"
          aria-expanded={showOriginal}
          aria-controls="original-lesson-text-panel"
          onClick={() => setShowOriginal((v) => !v)}
        >
          {showOriginal ? "Hide original text" : "Show original text"}
        </Button>

        {showOriginal && (
          <div
            id="original-lesson-text-panel"
            className="p-4 rounded-2xl bg-background border border-border-soft text-base text-foreground whitespace-pre-wrap"
          >
            {originalText}
          </div>
        )}
      </div>
    </Card>
  );
}
