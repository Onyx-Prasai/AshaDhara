/**
 * src/components/layout/Announcer.tsx
 *
 * Off-screen aria-live regions for dynamic announcements.
 *
 * Two regions:
 *   polite    — non-urgent: saved, loaded, navigated, etc.
 *   assertive — urgent errors that must interrupt the user
 *
 * Pattern: set message to empty string first, then to the new message
 * after a 50 ms tick. This forces screen readers to re-announce the
 * same text if it hasn't changed (e.g., repeated "Saved!" messages).
 *
 * Usage: via useAnnounce() → announce(message, priority?)
 */
"use client";

import { useEffect, useState } from "react";

interface AnnouncerProps {
  politeMessage:    string;
  assertiveMessage: string;
  /** Increment to force re-announcement of the same text */
  politeKey:    number;
  assertiveKey: number;
}

function LiveRegion({
  priority,
  message,
  msgKey,
}: {
  priority: "polite" | "assertive";
  message: string;
  msgKey: number;
}) {
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    // Clear → repopulate forces re-announcement even if text is identical
    setDisplayed("");
    const id = setTimeout(() => setDisplayed(message), 50);
    return () => clearTimeout(id);
  }, [message, msgKey]);

  return (
    <div
      role={priority === "assertive" ? "alert" : "status"}
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    >
      {displayed}
    </div>
  );
}

export default function Announcer({
  politeMessage,
  assertiveMessage,
  politeKey,
  assertiveKey,
}: AnnouncerProps) {
  return (
    <>
      <LiveRegion
        priority="polite"
        message={politeMessage}
        msgKey={politeKey}
      />
      <LiveRegion
        priority="assertive"
        message={assertiveMessage}
        msgKey={assertiveKey}
      />
    </>
  );
}
