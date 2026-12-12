/**
 * src/components/lessons/ListenMode.tsx
 *
 * LISTEN mode:
 *   - Uses browser window.speechSynthesis (never autoplays)
 *   - Controls: Play, Pause, Stop, Slower, Faster (speed shown as text)
 *   - Highlights the current sentence while speaking
 *   - Full transcript shown below
 *   - Checks for matching language voice; warns plainly if missing
 */
"use client";

import { useState, useEffect, useRef, useMemo, type RefObject } from "react";
import clsx from "clsx";
import { Button, Card, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

export interface ListenData {
  listen_script: string;
  language?: string;
  approved?: boolean;
}

interface ListenModeProps {
  headingRef: RefObject<HTMLHeadingElement>;
  data: ListenData | null;
  language: string;
  wordHighlight?: boolean;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ListenMode({
  headingRef,
  data,
  language,
  wordHighlight = true,
}: ListenModeProps) {
  const { announce } = useAnnounce();

  const [isSupported, setIsSupported] = useState(true);
  const [hasLanguageVoice, setHasLanguageVoice] = useState(true);
  const [selectedVoiceLabel, setSelectedVoiceLabel] = useState<string>("");
  const [rate, setRate] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [activeCharIndex, setActiveCharIndex] = useState<number>(-1);

  const sentences = useMemo(
    () => (data?.listen_script ? splitSentences(data.listen_script) : []),
    [data?.listen_script]
  );

  // Refs to keep speech loop in sync without stale closures
  const stoppedRef = useRef(false);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  const effectiveLang = data?.language ?? language;

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSupported(false);
      return;
    }

    function checkVoices() {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return; // still loading
      if (effectiveLang === "ne") {
        const neVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ne"));
        if (neVoice) {
          setHasLanguageVoice(true);
          setSelectedVoiceLabel(`${neVoice.name} (${neVoice.lang})`);
          return;
        }
        const hiVoice = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
        if (hiVoice) {
          setHasLanguageVoice(true);
          setSelectedVoiceLabel(`Fallback: ${hiVoice.name} (${hiVoice.lang})`);
          return;
        }
        setHasLanguageVoice(false);
        setSelectedVoiceLabel("");
      } else {
        const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
        setHasLanguageVoice(Boolean(enVoice));
        setSelectedVoiceLabel(enVoice ? `${enVoice.name} (${enVoice.lang})` : "");
      }
    }

    checkVoices();
    window.speechSynthesis.addEventListener("voiceschanged", checkVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", checkVoices);
      window.speechSynthesis.cancel();
    };
  }, [effectiveLang]);

  function speakFrom(index: number) {
    if (!isSupported || sentences.length === 0) return;

    if (index >= sentences.length) {
      setIsPlaying(false);
      setIsPaused(false);
      setActiveIndex(-1);
      announce("Finished reading the lesson.");
      return;
    }

    stoppedRef.current = false;
    setActiveIndex(index);
    setActiveCharIndex(-1);

    const utterance = new SpeechSynthesisUtterance(sentences[index]);
    utterance.onboundary = (event) => {
      if (wordHighlight && event.name === "word") {
        setActiveCharIndex(event.charIndex);
      }
    };
    utterance.rate = rateRef.current;

    const voices = window.speechSynthesis.getVoices();
    if (effectiveLang === "ne") {
      const neVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ne"));
      const hiVoice = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
      const chosen = neVoice ?? hiVoice;
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = "ne-NP";
      }
    } else {
      const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      utterance.lang = "en-US";
      if (enVoice) utterance.voice = enVoice;
    }

    utterance.onend = () => {
      if (!stoppedRef.current) {
        speakFrom(index + 1);
      }
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setActiveIndex(-1);
    };

    window.speechSynthesis.speak(utterance);
  }

  function handlePlay() {
    if (!isSupported || sentences.length === 0) return;

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsPlaying(true);
      announce("Resumed audio.");
      return;
    }

    window.speechSynthesis.cancel();
    setIsPlaying(true);
    setIsPaused(false);
    speakFrom(activeIndex >= 0 ? activeIndex : 0);
  }

  function handlePause() {
    if (!isSupported || !isPlaying) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
    setIsPlaying(false);
    announce("Paused audio.");
  }

  function handleStop() {
    if (!isSupported) return;
    stoppedRef.current = true;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setActiveIndex(-1);
    setActiveCharIndex(-1);
    announce("Stopped audio.");
  }

  function changeSpeed(delta: number) {
    const next = Math.min(1.75, Math.max(0.5, Math.round((rate + delta) * 100) / 100));
    setRate(next);
    rateRef.current = next;
    announce(`Speed set to ${next.toFixed(2)} times.`);

    // If currently speaking, restart current sentence at the new speed
    if (isPlaying && activeIndex >= 0) {
      stoppedRef.current = true;
      window.speechSynthesis.cancel();
      setTimeout(() => {
        speakFrom(activeIndex);
      }, 40);
    }
  }

  return (
    <Card as="section" aria-labelledby="mode-listen-heading" className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="mode-listen-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-foreground focus:outline-none"
        >
          Listen — Audio Lesson
        </h2>
        <Badge variant="accent" icon="🎧">
          Speed: {rate.toFixed(2)}x
        </Badge>
      </div>

      {!data ? (
        <p className="text-muted">
          The audio script has not been generated yet. Ask your teacher to generate accessible versions.
        </p>
      ) : (
        <>
          {!isSupported && (
            <div
              role="note"
              className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm"
            >
              This browser does not support built-in speech reading. You can read the full
              transcript below.
            </div>
          )}

          {effectiveLang === "ne" && !data.approved && (
            <div
              role="note"
              className="p-3 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold"
            >
              ⚠️ AI-generated Nepali. Please check before sharing
            </div>
          )}

          {isSupported && selectedVoiceLabel && (
            <p className="text-xs text-muted">
              Using voice: <span className="font-semibold text-foreground">{selectedVoiceLabel}</span>
            </p>
          )}

          {isSupported && !hasLanguageVoice && (
            <div
              role="note"
              className="p-4 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-sm"
            >
              {effectiveLang === "ne"
                ? "No Nepali voice found on this device. Showing the transcript instead."
                : "No English voice found on this device. Showing the transcript instead."}
            </div>
          )}

          {/* Audio controls — never autoplay */}
          <div
            className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-background border border-border-soft"
            role="group"
            aria-label="Audio playback controls"
          >
            <Button
              type="button"
              variant="primary"
              onClick={handlePlay}
              disabled={!isSupported || isPlaying}
            >
              ▶ {isPaused ? "Resume" : "Play"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handlePause}
              disabled={!isSupported || !isPlaying}
            >
              ⏸ Pause
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleStop}
              disabled={!isSupported || (!isPlaying && !isPaused && activeIndex === -1)}
            >
              ⏹ Stop
            </Button>

            <div className="flex items-center gap-2 sm:ml-auto">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => changeSpeed(-0.25)}
                disabled={rate <= 0.5}
              >
                Slower
              </Button>
              <span className="text-sm font-semibold text-foreground px-2" aria-live="polite">
                {rate.toFixed(2)}x
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => changeSpeed(0.25)}
                disabled={rate >= 1.75}
              >
                Faster
              </Button>
            </div>
          </div>

          {/* Highlighted transcript */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground">
              Full transcript
            </h3>
            <div
              className="space-y-2 p-4 rounded-2xl bg-background border border-border-soft"
              lang={effectiveLang === "ne" ? "ne" : "en"}
            >
              {sentences.map((sentence, idx) => {
                const isCurrent = idx === activeIndex;
                if (isCurrent && wordHighlight && activeCharIndex >= 0) {
                  let offset = 0;
                  return (
                    <p
                      key={idx}
                      className="px-3 py-2 rounded-xl text-lg bg-accent-soft text-foreground font-semibold border-l-4 border-accent"
                    >
                      {sentence.split(/(\s+)/).map((tok, ti) => {
                        const start = offset;
                        offset += tok.length;
                        const isWord = !/^\s+$/.test(tok);
                        const isActiveWord =
                          isWord &&
                          activeCharIndex >= start &&
                          activeCharIndex < offset;
                        return (
                          <span
                            key={ti}
                            className={
                              isActiveWord
                                ? "bg-accent text-accent-fg px-1 rounded"
                                : undefined
                            }
                          >
                            {tok}
                          </span>
                        );
                      })}
                    </p>
                  );
                }
                return (
                  <p
                    key={idx}
                    className={clsx(
                      "px-3 py-2 rounded-xl text-lg transition-colors",
                      isCurrent
                        ? "bg-accent-soft text-foreground font-semibold border-l-4 border-accent"
                        : "text-foreground"
                    )}
                  >
                    {sentence}
                  </p>
                );
              })}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
