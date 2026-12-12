/**
 * src/app/lessons/page.tsx
 *
 * Lists all lessons from MySQL with empty and error states.
 */

import Link from "next/link";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { Heading, Card, Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Lessons",
};

export const dynamic = "force-dynamic";

export default async function LessonsPage() {
  let lessons: Array<{
    id: number;
    title: string;
    subject: string;
    grade: string;
    language: string;
    created_at: string;
    material_count: number;
  }> = [];
  let dbError = "";

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT l.id, l.title, l.subject, l.grade, l.language, l.created_at,
              COUNT(m.id) AS material_count
       FROM lessons l
       LEFT JOIN materials m ON l.id = m.lesson_id
       GROUP BY l.id
       ORDER BY l.id DESC`
    );
    lessons = rows.map((r) => ({
      id: Number(r.id),
      title: String(r.title),
      subject: String(r.subject || "General"),
      grade: String(r.grade || "Grade 5"),
      language: String(r.language || "en"),
      created_at: new Date(r.created_at).toISOString(),
      material_count: Number(r.material_count ?? 0),
    }));
  } catch {
    dbError = "We could not load lessons right now. Please make sure XAMPP MySQL is running.";
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h1" size="xl">
            Lessons
          </Heading>
          <p className="text-muted mt-1">
            Open a lesson to review AI versions or launch Read, Listen, See, and Practice modes.
          </p>
        </div>

        <Link
          href="/lessons/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch shadow-sm transition-colors"
        >
          + New lesson
        </Link>
      </div>

      {dbError && (
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm">
          {dbError}
        </div>
      )}

      {!dbError && lessons.length === 0 && (
        <Card className="p-8 text-center space-y-3">
          <p className="text-lg font-semibold text-foreground">No lessons created yet</p>
          <p className="text-sm text-muted">
            Paste text, upload a PDF, or take a photo of a textbook page to create your first lesson.
          </p>
          <div className="pt-2">
            <Link
              href="/lessons/new"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch"
            >
              Add your first lesson
            </Link>
          </div>
        </Card>
      )}

      {lessons.length > 0 && (
        <ul role="list" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <Card as="article" className="p-6 h-full flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Heading as="h2" size="md">
                      {lesson.title}
                    </Heading>
                    <Badge
                      variant={lesson.material_count > 0 ? "accent" : "warning"}
                      icon={lesson.material_count > 0 ? "✓" : "⏳"}
                    >
                      {lesson.material_count > 0 ? "Ready" : "Draft"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted">
                    {lesson.subject} · {lesson.grade} ·{" "}
                    {lesson.language === "ne" ? "Nepali" : "English"} ·{" "}
                    <time dateTime={lesson.created_at}>
                      {new Date(lesson.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </p>
                </div>

                <div className="pt-2 border-t border-border-soft flex justify-end">
                  <Link
                    href={`/lessons/${lesson.id}`}
                    className="inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch transition-colors"
                    aria-label={`Open lesson ${lesson.title}`}
                  >
                    Open lesson →
                  </Link>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
