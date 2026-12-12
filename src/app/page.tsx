/**
 * src/app/page.tsx — Public Home Page
 *
 * Explains AashaDhara clearly for visitors, teachers, families, and judges.
 * Separate from the logged-in dashboard at /dashboard.
 */

import Link from "next/link";
import type { Metadata } from "next";
import { Heading, Card, Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "AashaDhara — Inclusive Learning Companion",
};

const HOW_IT_WORKS = [
  {
    step: "1",
    icon: "📸",
    title: "Snap a photo",
    desc: "Take a photo of a textbook page, upload a PDF, or paste lesson text.",
  },
  {
    step: "2",
    icon: "✨",
    title: "AI makes it simple",
    desc: "Local AI turns that text into Easy Read, audio, visual steps, and a gentle quiz.",
  },
  {
    step: "3",
    icon: "🎧",
    title: "The child learns their way",
    desc: "Each student opens the lesson in the format and comfort settings that fit them.",
  },
  {
    step: "4",
    icon: "📊",
    title: "The teacher sees progress",
    desc: "Teachers review all AI output and see encouraging insights on what helped most.",
  },
];

const WHO_IT_HELPS = [
  {
    title: "Low vision",
    icon: "🔍",
    gets: "High-contrast theme, 4 text size levels up to 200%, and 56 px touch targets.",
  },
  {
    title: "Blind",
    icon: "🔊",
    titleNote: "Screen-reader first",
    gets: "Full NVDA keyboard navigation, landmarks, aria-live announcements, and full alt_text on every step.",
  },
  {
    title: "Deaf or hard of hearing",
    icon: "📝",
    gets: "Every audio lesson includes a complete, synchronized written transcript.",
  },
  {
    title: "Dyslexia",
    icon: "📖",
    gets: "Atkinson Hyperlegible font, syllable-friendly spacing, reading ruler, and cream/blue/green tints.",
  },
  {
    title: "Learning disability",
    icon: "🧩",
    gets: "Short one-idea sentences, key-word meanings on tap, visual steps, and untimed practice with hints.",
  },
  {
    title: "Attention & sensory needs",
    icon: "🌿",
    gets: "Focus mode (hides sidebar), Calm mode (no animations or confetti), and optional break reminders.",
  },
  {
    title: "Motor needs",
    icon: "⌨️",
    gets: "100% keyboard-operable controls, larger focus rings, voice answers, and no drag-and-drop-only tasks.",
  },
  {
    title: "Low literacy / multilingual",
    icon: "🇳🇵",
    gets: "Simple Nepali explanations with English terms in brackets and tap-to-listen word helpers.",
  },
];

const FEATURES = [
  {
    name: "Easy Read",
    example: "“The sun warms water.” — short sentences, one idea per line, with tap-for-meaning words.",
  },
  {
    name: "Listen",
    example: "Calm spoken audio with Play, Pause, Slower/Faster speed, word highlighting, and full transcript.",
  },
  {
    name: "See",
    example: "Numbered step cards with simple SVG illustrations and full text descriptions.",
  },
  {
    name: "Practice",
    example: "Four untimed quiz questions with gentle hints and kind, encouraging feedback.",
  },
  {
    name: "Nepali explainer",
    example: "English summary first, then simple Nepali using a Class 4–8 school glossary.",
  },
  {
    name: "IEP draft",
    example: "Editable, strengths-based weekly goals and accommodations — never a diagnosis.",
  },
  {
    name: "Progress",
    example: "Accessible charts with data-table alternatives and encouraging student summaries.",
  },
];

export default function PublicHomePage() {
  return (
    <div className="max-w-5xl mx-auto space-y-10 py-2">
      {/* 1. Hero */}
      <Card as="section" aria-labelledby="hero-heading" className="p-8 sm:p-10 space-y-5">
        <Badge variant="accent" icon="🌊">
          Inclusive Learning Companion
        </Badge>
        <Heading as="h1" size="2xl" id="hero-heading">
          AashaDhara
        </Heading>
        <p className="text-xl sm:text-2xl font-semibold text-foreground">
          One lesson. Every child. Their own way to understand.
        </p>
        <p className="text-sm text-muted font-medium">
          AI supports teachers. It does not diagnose children.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-base font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch shadow-sm transition-colors"
          >
            Try the demo →
          </Link>
          <Link
            href="/login#login-email"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-base font-semibold border border-border text-foreground hover:bg-border-soft min-h-touch transition-colors"
          >
            Sign in
          </Link>
        </div>
      </Card>

      {/* 2. The problem */}
      <section aria-labelledby="problem-heading" className="space-y-4">
        <Heading as="h2" size="lg" id="problem-heading">
          Why one textbook format is not enough
        </Heading>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card as="article" className="p-6 space-y-2">
            <p className="text-base font-semibold text-foreground">
              Built for one kind of reader
            </p>
            <p className="text-sm text-muted">
              Most printed chapters use dense paragraphs and small print that shut out students who need short sentences, audio, or larger text.
            </p>
          </Card>
          <Card as="article" className="p-6 space-y-2">
            <p className="text-base font-semibold text-foreground">
              Teachers lack preparation time
            </p>
            <p className="text-sm text-muted">
              Rewriting every daily lesson into Easy Read, visual cards, and bilingual notes by hand takes hours teachers do not have.
            </p>
          </Card>
          <Card as="article" className="p-6 space-y-2">
            <p className="text-base font-semibold text-foreground">
              Every child learns differently
            </p>
            <p className="text-sm text-muted">
              When the same lesson is offered in multiple accessible formats, students stay included in the same classroom topic together.
            </p>
          </Card>
        </div>
      </section>

      {/* 3. How it works */}
      <section aria-labelledby="how-heading" className="space-y-4">
        <Heading as="h2" size="lg" id="how-heading">
          How it works in 4 steps
        </Heading>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.step}>
              <Card as="article" className="p-5 h-full space-y-2">
                <span aria-hidden="true" className="text-3xl block">
                  {item.icon}
                </span>
                <p className="text-xs font-bold uppercase text-accent">
                  Step {item.step}
                </p>
                <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted">{item.desc}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Who it helps */}
      <section aria-labelledby="who-heading" className="space-y-4">
        <Heading as="h2" size="lg" id="who-heading">
          Who AashaDhara helps
        </Heading>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WHO_IT_HELPS.map((item) => (
            <Card key={item.title} as="article" className="p-5 space-y-2">
              <span aria-hidden="true" className="text-2xl block">
                {item.icon}
              </span>
              <h3 className="text-base font-bold text-foreground">{item.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{item.gets}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 5. Features */}
      <section aria-labelledby="features-heading" className="space-y-4">
        <Heading as="h2" size="lg" id="features-heading">
          Features built from one lesson
        </Heading>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FEATURES.map((f) => (
            <Card key={f.name} as="article" className="p-5 space-y-1.5">
              <h3 className="text-base font-bold text-foreground">{f.name}</h3>
              <p className="text-sm text-muted">{f.example}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 6. Accessibility promise */}
      <Card
        id="accessibility-statement"
        as="section"
        aria-labelledby="a11y-promise-heading"
        className="p-6 space-y-3"
      >
        <Heading as="h2" size="lg" id="a11y-promise-heading">
          Our accessibility promise
        </Heading>
        <p className="text-sm text-foreground leading-relaxed">
          AashaDhara targets <strong>WCAG 2.2 Level AA</strong>. Every flow is built for
          keyboard-only navigation (with no single-character shortcuts), tested with NVDA screen
          reader landmarks and <code className="font-mono">aria-live</code> announcements, and
          verified for 4.5:1 contrast across Light, Dark, and High-contrast themes, 200% zoom, and
          320px reflow.
        </p>
        <p className="text-sm text-muted">
          <strong>Known limits:</strong> Spoken audio in Listen mode relies on voices installed in
          your browser or operating system (if a Nepali voice is unavailable, the full transcript is
          shown). First-time Nepali photo OCR downloads ~15 MB of language data in the browser.
        </p>
      </Card>

      {/* 7. Safety and privacy */}
      <Card
        as="section"
        aria-labelledby="safety-privacy-heading"
        className="p-6 space-y-3"
      >
        <Heading as="h2" size="lg" id="safety-privacy-heading">
          Safety and privacy
        </Heading>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-foreground">
          <li>
            <strong>No diagnosis:</strong> AashaDhara never diagnoses disabilities or uses
            negative labels. Supports are chosen by teachers with families.
          </li>
          <li>
            <strong>Teacher review:</strong> Teachers can edit, reject, and regenerate every
            AI-generated version and IEP draft.
          </li>
          <li>
            <strong>Minimal data &amp; demo data only:</strong> Student profiles use pseudonyms
            only (such as Aarav, Sita, and Ramesh). All seeded schools, accounts, and progress are
            synthetic demo data stored locally in MySQL.
          </li>
        </ul>
      </Card>

      {/* 8. Page links footer */}
      <Card as="section" aria-labelledby="public-links-heading" className="p-5">
        <Heading as="h2" size="sm" id="public-links-heading" className="mb-3">
          Explore AashaDhara
        </Heading>
        <ul className="flex flex-wrap gap-4 text-sm font-semibold">
          <li>
            <Link href="/about" className="text-accent underline underline-offset-2">
              About
            </Link>
          </li>
          <li>
            <a
              href="#accessibility-statement"
              className="text-accent underline underline-offset-2"
            >
              Accessibility statement
            </a>
          </li>
          <li>
            <Link href="/about#about-privacy-heading" className="text-accent underline underline-offset-2">
              Privacy
            </Link>
          </li>
          <li>
            <Link href="/login#demo-accounts-heading" className="text-accent underline underline-offset-2">
              Demo accounts
            </Link>
          </li>
        </ul>
      </Card>
    </div>
  );
}
