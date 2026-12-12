/**
 * src/components/students/StudentsList.tsx
 *
 * Displays all student profiles (pseudonym-first, non-diagnostic)
 * with their learning support badges and link to edit/view.
 */
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, Badge, Heading } from "@/components/ui";
import { getSupportLabel, type StudentRecord } from "@/lib/studentSupports";

export default function StudentsList() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/students", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.ok) {
          setError(data.error || "Could not load students.");
          return;
        }
        setStudents(data.students ?? []);
      })
      .catch(() => setError("Could not connect to the server."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <p className="text-muted" role="status">
        Loading students...
      </p>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm"
      >
        {error}
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-lg font-semibold text-foreground">No students added yet</p>
        <p className="text-sm text-muted">
          Add a student using a pseudonym or visit /api/setup to seed the 3 demo students.
        </p>
      </Card>
    );
  }

  return (
    <ul role="list" className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {students.map((student) => (
        <li key={student.id}>
          <Card as="article" className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Heading as="h2" size="md">
                    {student.pseudonym}
                  </Heading>
                  <p className="text-xs text-muted mt-0.5">
                    {student.preferences?.grade || student.class_name || "Grade 5"}
                  </p>
                </div>

                {student.preferences?.preferred_mode && (
                  <Badge variant="accent">
                    Prefers: {student.preferences.preferred_mode}
                  </Badge>
                )}
              </div>

              {student.preferences?.strengths && (
                <p className="text-sm text-foreground">
                  <span className="font-semibold">Strengths: </span>
                  {student.preferences.strengths}
                </p>
              )}

              {student.needs && student.needs.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Learning supports">
                  {student.needs.map((key) => {
                    const info = getSupportLabel(key);
                    return (
                      <Badge key={key} variant="muted" icon={info.icon}>
                        {info.label}
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-border-soft flex flex-wrap justify-end gap-2">
              <Link
                href={`/students/${student.id}/iep`}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-semibold border border-border text-foreground hover:bg-border-soft min-h-touch transition-colors"
                aria-label={`Open IEP for ${student.pseudonym}`}
              >
                IEP Plan
              </Link>
              <Link
                href={`/students/${student.id}`}
                className="inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch transition-colors"
                aria-label={`Edit profile for ${student.pseudonym}`}
              >
                Open profile →
              </Link>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
