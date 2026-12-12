import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // All mapped to CSS custom properties — theme-aware automatically
        background:   "var(--color-bg)",
        surface:      "var(--color-surface)",
        foreground:   "var(--color-text)",
        muted:        "var(--color-muted)",
        border:       "var(--color-border)",
        "border-soft":"var(--color-border-soft)",
        accent: {
          DEFAULT:    "var(--color-accent)",
          fg:         "var(--color-accent-fg)",
          hover:      "var(--color-accent-hover)",
          soft:       "var(--color-accent-soft)",
        },
        danger: {
          DEFAULT:    "var(--color-danger)",
          fg:         "var(--color-danger-fg)",
          soft:       "var(--color-danger-soft)",
        },
        primary: {
          DEFAULT:    "var(--btn-primary-bg)",
          fg:         "var(--btn-primary-fg)",
          hover:      "var(--btn-primary-hover)",
        },
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        sm:   "var(--shadow-sm)",
      },
      fontFamily: {
        sans:    ["var(--font-sans)", "system-ui", "sans-serif"],
        dyslexic:["var(--font-dyslexic)", "system-ui", "sans-serif"],
      },
      // Minimum touch target — 44 × 44 px per WCAG 2.5.5
      minHeight: { "touch": "2.75rem" },
      minWidth:  { "touch": "2.75rem" },
    },
  },
  plugins: [],
};

export default config;
