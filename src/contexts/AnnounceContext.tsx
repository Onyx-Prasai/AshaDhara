/**
 * src/contexts/AnnounceContext.tsx
 *
 * Provides a global `announce(message, priority?)` function that
 * sends a message to the aria-live regions in <Announcer />.
 *
 * Usage:
 *   const { announce } = useAnnounceContext()
 *   announce("Lesson saved successfully.")
 *   announce("Error: file too large.", "assertive")
 */
"use client";

import { createContext, useContext } from "react";

export type AnnouncePriority = "polite" | "assertive";

export interface AnnounceContextValue {
  announce: (message: string, priority?: AnnouncePriority) => void;
}

export const AnnounceContext = createContext<AnnounceContextValue>({
  announce: () => {},
});

export function useAnnounceContext(): AnnounceContextValue {
  return useContext(AnnounceContext);
}
