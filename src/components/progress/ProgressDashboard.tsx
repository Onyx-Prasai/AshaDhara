/**
 * src/components/progress/ProgressDashboard.tsx
 *
 * Accessible class & per-student progress dashboard:
 *   - Class overview cards (Lessons practiced, Concepts understood, Helpful hints used)
 *   - Accessible mode usage chart (text summary, striped/labelled bars, "Show as data table")
 *   - Per-student table with encouraging wording (never negative labels)
 *   - Per-student detail view (focus moves to heading on selection)
 *   - "Load 5-day demo progress" seed button (marked clearly as Demo data)
 *   - CSV export + Print-friendly report
 */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button, Card, Badge, Heading, Select } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

interface Overview {
  lessons_practiced: number;
  total_sessions: number;
  avg_understood_pct: number;
  hints_used: number;
}

interface ModeBreakdownItem {
  mode: string;
  label: string;
  count: number;
}

interface StudentSummary {
  student_id: number;
  pseudonym: string;
  sessions: number;
  avg_score: number | null;
  hints_used: number;
  top_mode: string;
  encouraging_note: string;
}

interface SessionRow {
  id: number;
  student_id: number;
  pseudonym: string;
  lesson_id: number;
  lesson_title: string;
  mode: string;
  mode_label: string;
  score: number | null;
  hints_used: number;
  created_at: string;
}

interface ProgressResponse {
  ok: boolean;
  overview: Overview;
  mode_breakdown: ModeBreakdownItem[];
  per_student: StudentSummary[];
  sessions: SessionRow[];
  error?: string;
}

const BAR_PATTERNS: Record<string, string> = {
  easy_read: "repeating-linear-gradient(45deg, var(--color-accent), var(--color-accent) 6px, transparent 6px, transparent 10px)",
  listen: "repeating-linear-gradient(-45deg, var(--color-accent), var(--color-accent) 6px, transparent 6px, transparent 10px)",
  visual: "repeating-linear-gradient(0deg, var(--color-accent), var(--color-accent) 5px, transparent 5px, transparent 9px)",
  quiz: "var(--color-accent)",
};

export default function ProgressDashboard() {
  const { announce } = useAnnounce();

  const [data, setData] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);
  const [demoSeeded, setDemoSeeded] = useState(false);

  const studentDetailHeadingRef = useRef<HTMLHeadingElement>(null);

  const loadProgress = useCallback(async () => {
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      const json: ProgressResponse = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Could not load progress.");
        return;
      }
      setData(json);
    } catch {
      setError("Could not connect to the server to load progress.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  async function handleSeedDemo() {
    setError("");
    setIsSeedingDemo(true);
    announce("Loading 5 days of demo progress...");

    try {
      const res = await fetch("/api/progress/demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not seed demo progress.");
      }
      setDemoSeeded(true);
      await loadProgress();
      announce(json.message || "Demo progress loaded.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not seed demo progress.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setIsSeedingDemo(false);
    }
  }

  function handleSelectStudent(studentId: string) {
    setSelectedStudentId(studentId);
    if (studentId) {
      const found = data?.per_student.find(
        (s) => String(s.student_id) === studentId
      );
      if (found) {
        announce(`Showing progress for ${found.pseudonym}.`);
      }
      setTimeout(() => {
        studentDetailHeadingRef.current?.focus();
      }, 50);
    }
  }

  function handleExportCsv() {
    if (!data) return;
    const headers = [
      "Student",
      "Lesson",
      "Mode",
      "Score (%)",
      "Hints Used",
      "Date",
    ];
    const csvRows = [
      headers.join(","),
      ...data.sessions.map((s) =>
        [
          `"${s.pseudonym.replace(/"/g, '""')}"`,
          `"${s.lesson_title.replace(/"/g, '""')}"`,
          `"${s.mode_label.replace(/"/g, '""')}"`,
          s.score !== null ? String(s.score) : "",
          String(s.hints_used),
          `"${new Date(s.created_at).toISOString()}"`,
        ].join(",")
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aashadhara-progress.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    announce("Progress exported as CSV file.");
  }

  if (loading) {
    return (
      <p className="text-muted" role="status">
        Loading class progress...
      </p>
    );
  }

  if (error && !data) {
    return (
      <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger">
        {error}
      </div>
    );
  }

  const overview = data?.overview ?? {
    lessons_practiced: 0,
    total_sessions: 0,
    avg_understood_pct: 0,
    hints_used: 0,
  };
  const modeBreakdown = data?.mode_breakdown ?? [];
  const maxModeCount = Math.max(1, ...modeBreakdown.map((m) => m.count));
  const totalModeSessions = modeBreakdown.reduce((s, m) => s + m.count, 0);
  const topModeItem = modeBreakdown.reduce<ModeBreakdownItem | null>(
    (best, cur) => (!best || cur.count > best.count ? cur : best),
    null
  );

  const selectedStudent =
    data?.per_student.find((s) => String(s.student_id) === selectedStudentId) ??
    null;
  const selectedStudentSessions = selectedStudent
    ? (data?.sessions ?? []).filter(
        (r) => r.student_id === selectedStudent.student_id
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleSeedDemo}
            disabled={isSeedingDemo}
          >
            {isSeedingDemo ? "Loading demo data..." : "✨ Load 5-day demo progress"}
          </Button>
          {demoSeeded && (
            <Badge variant="warning" icon="🧪">
              Includes demo data
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleExportCsv}
            disabled={!data || data.sessions.length === 0}
          >
            ⬇️ Export CSV
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => window.print()}
          >
            🖨️ Print report
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm">
          {error}
        </div>
      )}

      {/* Class Overview Cards */}
      <section aria-labelledby="class-overview-heading" className="space-y-3">
        <Heading as="h2" size="md" id="class-overview-heading">
          Class overview
        </Heading>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stats-grid">
          <Card as="article" className="p-6 space-y-2">
            <span aria-hidden="true" className="text-3xl">📚</span>
            <p className="text-4xl font-bold text-foreground">
              {overview.lessons_practiced}
            </p>
            <p className="text-sm text-muted font-medium">
              Lessons practiced ({overview.total_sessions} total sessions)
            </p>
          </Card>

          <Card as="article" className="p-6 space-y-2">
            <span aria-hidden="true" className="text-3xl">✅</span>
            <p className="text-4xl font-bold text-foreground">
              {overview.avg_understood_pct}%
            </p>
            <p className="text-sm text-muted font-medium">
              Concepts understood on average
            </p>
          </Card>

          <Card as="article" className="p-6 space-y-2">
            <span aria-hidden="true" className="text-3xl">💡</span>
            <p className="text-4xl font-bold text-foreground">
              {overview.hints_used}
            </p>
            <p className="text-sm text-muted font-medium">
              Helpful hints used during practice
            </p>
          </Card>
        </div>
      </section>

      {/* Accessible Chart: Learning Modes Used */}
      <Card as="section" aria-labelledby="modes-chart-heading" className="p-6 space-y-4">
        <Heading as="h2" size="sm" id="modes-chart-heading">
          How students are learning
        </Heading>

        {/* Plain-text summary */}
        <p className="text-sm text-muted">
          {totalModeSessions === 0
            ? "No learning sessions recorded yet."
            : `${totalModeSessions} learning sessions recorded. Most used mode: ${topModeItem?.label} (${topModeItem?.count} sessions).`}
        </p>

        {/* Visual chart with patterns + numeric labels (never color alone) */}
        <div
          aria-hidden="true"
          className="grid grid-cols-4 gap-4 items-end h-36 pt-4"
          role="presentation"
        >
          {modeBreakdown.map((item) => {
            const pct = Math.round((item.count / maxModeCount) * 100);
            return (
              <div key={item.mode} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-xs font-bold text-foreground">
                  {item.count}
                </span>
                <div
                  className="w-full max-w-[64px] rounded-t-lg border border-border"
                  style={{
                    height: `${Math.max(pct, item.count === 0 ? 4 : 12)}%`,
                    background: BAR_PATTERNS[item.mode] ?? "var(--color-accent)",
                  }}
                />
                <span className="text-xs font-medium text-muted text-center">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Accessible data table alternative */}
        <details>
          <summary className="text-xs text-muted cursor-pointer hover:text-foreground underline underline-offset-2 w-fit">
            Show as data table
          </summary>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-sm border-collapse">
              <caption className="sr-only">
                Number of sessions completed in each learning mode
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                    Learning mode
                  </th>
                  <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                    Sessions
                  </th>
                </tr>
              </thead>
              <tbody>
                {modeBreakdown.map((item) => (
                  <tr key={item.mode}>
                    <th scope="row" className="px-3 py-2 text-left font-medium text-foreground border-b border-border-soft">
                      {item.label}
                    </th>
                    <td className="px-3 py-2 text-foreground border-b border-border-soft">
                      {item.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      {/* Per-student table */}
      <Card as="section" aria-labelledby="per-student-table-heading" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading as="h2" size="sm" id="per-student-table-heading">
            Student progress
          </Heading>

          <div className="w-full sm:w-56 no-print">
            <Select
              id="student-filter-select"
              label="Focus on one student"
              value={selectedStudentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
            >
              <option value="">All students</option>
              {(data?.per_student ?? []).map((st) => (
                <option key={st.student_id} value={String(st.student_id)}>
                  {st.pseudonym}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">
              Progress summary for each student in the class
            </caption>
            <thead>
              <tr>
                <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Student
                </th>
                <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Sessions
                </th>
                <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Understood
                </th>
                <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Summary
                </th>
                <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold text-muted border-b border-border-soft no-print">
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.per_student ?? []).map((st) => (
                <tr key={st.student_id}>
                  <th scope="row" className="px-3 py-3 text-left font-semibold text-foreground border-b border-border-soft">
                    {st.pseudonym}
                  </th>
                  <td className="px-3 py-3 text-foreground border-b border-border-soft">
                    {st.sessions}
                  </td>
                  <td className="px-3 py-3 text-foreground border-b border-border-soft">
                    {st.avg_score !== null ? `${st.avg_score}%` : "—"}
                  </td>
                  <td className="px-3 py-3 text-foreground border-b border-border-soft">
                    {st.encouraging_note}
                  </td>
                  <td className="px-3 py-3 text-right border-b border-border-soft no-print">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSelectStudent(String(st.student_id))}
                      aria-label={`View progress details for ${st.pseudonym}`}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Per-student detail view */}
      {selectedStudent && (
        <Card as="section" aria-labelledby="student-detail-heading" className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="student-detail-heading"
              ref={studentDetailHeadingRef}
              tabIndex={-1}
              className="text-xl font-bold text-foreground focus:outline-none"
            >
              {selectedStudent.pseudonym}&rsquo;s learning journey
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="no-print"
              onClick={() => setSelectedStudentId("")}
            >
              Close details
            </Button>
          </div>

          <div className="p-4 rounded-2xl bg-accent-soft text-foreground text-base font-medium">
            🌟 {selectedStudent.encouraging_note}
          </div>

          {selectedStudentSessions.length === 0 ? (
            <p className="text-sm text-muted">
              No sessions recorded for {selectedStudent.pseudonym} yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <caption className="sr-only">
                  Recent learning sessions for {selectedStudent.pseudonym}
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                      Lesson
                    </th>
                    <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                      Mode
                    </th>
                    <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                      Score
                    </th>
                    <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                      Hints
                    </th>
                    <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedStudentSessions.map((sess) => (
                    <tr key={sess.id}>
                      <th scope="row" className="px-3 py-2 text-left font-medium text-foreground border-b border-border-soft">
                        {sess.lesson_title}
                      </th>
                      <td className="px-3 py-2 text-foreground border-b border-border-soft">
                        {sess.mode_label}
                      </td>
                      <td className="px-3 py-2 text-foreground border-b border-border-soft">
                        {sess.score !== null ? `${sess.score}%` : "Completed"}
                      </td>
                      <td className="px-3 py-2 text-foreground border-b border-border-soft">
                        {sess.hints_used}
                      </td>
                      <td className="px-3 py-2 text-muted border-b border-border-soft">
                        {new Date(sess.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
