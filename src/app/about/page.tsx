/**
 * src/app/about/page.tsx
 *
 * About AashaDhara, AI safety commitment, and privacy notes.
 */

import type { Metadata } from "next";
import { Heading, Card } from "@/components/ui";

export const metadata: Metadata = {
  title: "About & Privacy",
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          About AashaDhara
        </Heading>
        <p className="text-muted mt-1">
          One lesson. Every child. Their own way to understand.
        </p>
      </div>

      <Card as="section" aria-labelledby="about-what-heading" className="p-6 space-y-3">
        <Heading as="h2" size="md" id="about-what-heading">
          What AashaDhara is
        </Heading>
        <p className="text-sm text-foreground leading-relaxed">
          AashaDhara is an inclusive learning companion built for classrooms. A teacher pastes
          lesson text, uploads a PDF, or takes a photo of a textbook page. Local AI helps turn
          that single lesson into four accessible ways to learn — <strong>Read</strong> (Easy Read),{" "}
          <strong>Listen</strong> (spoken audio), <strong>See</strong> (visual steps), and{" "}
          <strong>Practice</strong> (a gentle quiz with hints) — alongside a Teacher Plan and an
          editable IEP draft.
        </p>
      </Card>

      <Card as="section" aria-labelledby="about-ai-heading" className="p-6 space-y-3">
        <Heading as="h2" size="md" id="about-ai-heading">
          Our AI safety promise
        </Heading>
        <div
          role="note"
          className="p-4 rounded-2xl bg-accent-soft text-foreground text-sm font-semibold"
        >
          AI supports teachers, does not diagnose, and teachers review all output.
        </div>
        <ul className="list-disc pl-5 space-y-2 text-sm text-foreground">
          <li>
            All AI-generated materials are grounded strictly in the lesson text you provide.
          </li>
          <li>
            AashaDhara never diagnoses disabilities and never uses labels such as &ldquo;slow&rdquo;
            or &ldquo;weak&rdquo;.
          </li>
          <li>
            Teachers can edit, reject, and regenerate any AI output before sharing it with students.
          </li>
        </ul>
      </Card>

      <Card as="section" aria-labelledby="about-privacy-heading" className="p-6 space-y-3">
        <Heading as="h2" size="md" id="about-privacy-heading">
          Privacy and demo data
        </Heading>
        <ul className="list-disc pl-5 space-y-2 text-sm text-foreground">
          <li>
            <strong>Local-first:</strong> Both your database (MySQL via XAMPP) and AI model
            (Ollama <code className="font-mono">gemma4:e4b</code>) run locally on your machine.
            Lesson text is never sent to an external cloud AI service.
          </li>
          <li>
            <strong>Pseudonyms only:</strong> Student profiles store pseudonyms or first names
            only (such as Aarav, Sita, and Ramesh) — never full names, dates of birth, or medical
            records.
          </li>
          <li>
            <strong>How to delete data:</strong> Open any student profile under{" "}
            <strong>Students</strong> and click <strong>Delete student</strong> to permanently
            remove their profile, IEP drafts, and practice progress. You can also drop or empty
            tables in phpMyAdmin (<code className="font-mono">aashadhara</code> database) at any time.
          </li>
        </ul>
      </Card>
    </div>
  );
}
