/**
 * src/app/lessons/new/page.tsx
 *
 * Teacher page for adding a new lesson via paste, PDF, or photo OCR.
 */

import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import NewLessonForm from "@/components/lessons/NewLessonForm";

export const metadata: Metadata = {
  title: "Add New Lesson",
};

export default function NewLessonPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Add a new lesson
        </Heading>
        <p className="text-muted mt-1">
          Paste text, upload a PDF, or take a photo of a textbook page. You can check and edit
          every word before saving.
        </p>
      </div>

      <NewLessonForm />
    </div>
  );
}
