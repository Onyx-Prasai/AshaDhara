/**
 * src/app/students/page.tsx
 *
 * Lists all students (pseudonyms only) and links to add/edit profiles.
 */

import Link from "next/link";
import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import StudentsList from "@/components/students/StudentsList";

export const metadata: Metadata = {
  title: "Students",
};

export default function StudentsPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h1" size="xl">
            Students
          </Heading>
          <p className="text-muted mt-1">
            Learning supports chosen with each student and family. No diagnoses are stored.
          </p>
        </div>

        <Link
          href="/students/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch shadow-sm transition-colors"
        >
          + Add student
        </Link>
      </div>

      <StudentsList />
    </div>
  );
}
