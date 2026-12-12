/**
 * src/app/lessons/[id]/page.tsx
 *
 * Interactive lesson workspace.
 * If signed in as a student, loads ONLY their own student profile on the server
 * and passes it to LessonWorkspace so their supports apply automatically
 * without exposing other students' data.
 */

import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import type { StudentRecord, SupportKey, StudentPreferences } from "@/lib/studentSupports";
import LessonWorkspace from "@/components/lessons/LessonWorkspace";

export const metadata: Metadata = {
  title: "Lesson",
};

export const dynamic = "force-dynamic";

function parseJson<T>(val: unknown, fallback: T): T {
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return (val as T) ?? fallback;
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id } = await Promise.resolve(params);
  const lessonId = Number(id);

  if (!Number.isInteger(lessonId) || lessonId <= 0) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div
          role="alert"
          className="p-5 rounded-2xl bg-danger-soft text-danger border border-danger"
        >
          That lesson link does not look valid.
        </div>
      </div>
    );
  }

  const session = await getServerSession();
  let lockedStudent: StudentRecord | null = null;

  if (session?.role === "student" && session.studentId) {
    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT id, class_id, pseudonym, needs, preferences FROM students WHERE id = ? LIMIT 1`,
        [session.studentId]
      );
      if (rows.length > 0) {
        const r = rows[0];
        lockedStudent = {
          id: Number(r.id),
          class_id: Number(r.class_id),
          pseudonym: String(r.pseudonym),
          needs: parseJson<SupportKey[]>(r.needs, []),
          preferences: parseJson<StudentPreferences>(r.preferences, {}),
        };
      }
    } catch {
      lockedStudent = null;
    }
  }

  return (
    <LessonWorkspace
      lessonId={lessonId}
      userRole={session?.role ?? "teacher"}
      lockedStudent={lockedStudent}
    />
  );
}
