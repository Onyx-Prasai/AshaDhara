/**
 * src/hooks/useAnnounce.ts
 *
 * Convenience re-export so callers can write:
 *   import { useAnnounce } from "@/hooks/useAnnounce"
 *   const { announce } = useAnnounce()
 */
"use client";

export { useAnnounceContext as useAnnounce } from "@/contexts/AnnounceContext";
