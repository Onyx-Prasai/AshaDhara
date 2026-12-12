/**
 * src/app/snap/page.tsx
 *
 * "Snap & Learn" single-page photo-to-accessible-lesson flow.
 */

import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import type { StudentRecord, SupportKey, StudentPreferences } from "@/lib/studentSupports";
import { Heading } from "@/components/ui";
import SnapAndLearn from "@/components/snap/SnapAndLearn";

export const metadata: Metadata = {
  title: "Snap & Learn",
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

export default async function SnapPage() {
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
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Snap &amp; Learn 📸
        </Heading>
        <p className="text-muted mt-1">
          Take one photo of a textbook page and turn it into your favourite way to learn.
        </p>
      </div>

      <SnapAndLearn
        userRole={session?.role ?? "teacher"}
        lockedStudent={lockedStudent}
      />
    </div>
  );
}
