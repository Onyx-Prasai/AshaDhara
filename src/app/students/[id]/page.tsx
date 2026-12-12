/**
 * src/app/students/[id]/page.tsx
 *
 * View, edit, or delete a student learning profile.
 */

import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { Heading } from "@/components/ui";
import StudentForm from "@/components/students/StudentForm";
import type { StudentRecord, SupportKey, StudentPreferences } from "@/lib/studentSupports";

export const metadata: Metadata = {
  title: "Student Profile",
};

export const dynamic = "force-dynamic";

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  if (val !== null && val !== undefined) return val as T;
  return fallback;
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id } = await Promise.resolve(params);
  const studentId = Number(id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger">
          That student link does not look valid.
        </div>
      </div>
    );
  }

  let student: StudentRecord | null = null;
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT s.id, s.class_id, c.name AS class_name, s.pseudonym, s.needs, s.preferences
       FROM students s
       LEFT JOIN classes c ON s.class_id = c.id
       WHERE s.id = ?
       LIMIT 1`,
      [studentId]
    );
    if (rows.length > 0) {
      const r = rows[0];
      student = {
        id: Number(r.id),
        class_id: Number(r.class_id),
        class_name: String(r.class_name ?? "Grade 5 Science"),
        pseudonym: String(r.pseudonym),
        needs: parseJsonField<SupportKey[]>(r.needs, []),
        preferences: parseJsonField<StudentPreferences>(r.preferences, {}),
      };
    }
  } catch {
    student = null;
  }

  if (!student) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger">
          We could not find that student profile.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h1" size="xl">
            {student.pseudonym}&rsquo;s learning profile
          </Heading>
          <p className="text-muted mt-1">
            Update learning supports or remove this profile at any time.
          </p>
        </div>

        <a
          href={`/students/${student.id}/iep`}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold border border-border text-foreground hover:bg-border-soft min-h-touch transition-colors"
        >
          📋 Open IEP Plan
        </a>
      </div>

      <StudentForm mode="edit" initialStudent={student} />
    </div>
  );
}
