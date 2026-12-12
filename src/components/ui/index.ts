/**
 * src/components/ui/index.ts
 * Barrel export for all reusable UI primitives.
 */
export { default as Button }         from "./Button";
export { default as Card }           from "./Card";
export { default as Select }         from "./Select";
export { default as Toggle }         from "./Toggle";
export { default as Badge }          from "./Badge";
export { default as Heading }        from "./Heading";
export { default as VisuallyHidden } from "./VisuallyHidden";

export type { ButtonVariant, ButtonSize } from "./Button";
export type { BadgeVariant }             from "./Badge";
export type { A11ySettings }             from "@/hooks/useA11ySettings";
