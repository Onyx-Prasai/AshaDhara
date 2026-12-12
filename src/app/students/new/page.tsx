/**
 * src/app/students/new/page.tsx
 *
 * Create a new student learning profile.
 */

import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import StudentForm from "@/components/students/StudentForm";

export const metadata: Metadata = {
  title: "Add Student",
};

export default function NewStudentPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Add a student profile
        </Heading>
        <p className="text-muted mt-1">
          Use a pseudonym or first name only and pick the supports that help this student learn best.
        </p>
      </div>

      <StudentForm mode="create" />
    </div>
  );
}
