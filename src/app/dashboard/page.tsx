/**
 * src/app/dashboard/page.tsx — Logged-in Dashboard (Student "My lessons" or Teacher/Admin)
 */

import Link from "next/link";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { getServerSession } from "@/lib/auth";
import { Heading, Card, Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

interface RecentLesson {
  id: number;
  title: string;
  subject: string;
  grade: string;
  created_at: string;
  materials_ready: boolean;
}

interface DayCount {
  day: string;
  count: number;
}

async function getDashboardData() {
  const days: DayCount[] = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({ day: dayNames[d.getDay()], count: 0 });
  }

  try {
    const [[lessonCountRow]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM lessons`
    );
    const [[studentCountRow]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM students`
    );
    const [[avgScoreRow]] = await pool.execute<RowDataPacket[]>(
      `SELECT ROUND(AVG(score)) AS avg_score FROM progress WHERE score IS NOT NULL`
    );

    const [weeklyRows] = await pool.execute<RowDataPacket[]>(
      `SELECT DATE(created_at) AS d, COUNT(*) AS cnt
       FROM lessons
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)`
    );

    const countByDate = new Map<string, number>();
    for (const r of weeklyRows) {
      const dateStr = new Date(r.d).toISOString().slice(0, 10);
      countByDate.set(dateStr, Number(r.cnt));
    }

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days[6 - i].count = countByDate.get(key) ?? 0;
    }

    const [recentRows] = await pool.execute<RowDataPacket[]>(
      `SELECT l.id, l.title, l.subject, l.grade, l.created_at,
              COUNT(m.id) AS material_count
       FROM lessons l
       LEFT JOIN materials m ON l.id = m.lesson_id
       GROUP BY l.id
       ORDER BY l.id DESC
       LIMIT 5`
    );

    const recentLessons: RecentLesson[] = recentRows.map((r) => ({
      id: Number(r.id),
      title: String(r.title),
      subject: String(r.subject || "General"),
      grade: String(r.grade || "Grade 5"),
      created_at: new Date(r.created_at).toISOString(),
      materials_ready: Number(r.material_count) > 0,
    }));

    return {
      dbConnected: true,
      lessonCount: Number(lessonCountRow?.cnt ?? 0),
      studentCount: Number(studentCountRow?.cnt ?? 0),
      avgUnderstood:
        avgScoreRow?.avg_score !== null && avgScoreRow?.avg_score !== undefined
          ? `${Number(avgScoreRow.avg_score)}%`
          : "—",
      weeklyLessons: days,
      recentLessons,
    };
  } catch {
    return {
      dbConnected: false,
      lessonCount: 0,
      studentCount: 0,
      avgUnderstood: "—",
      weeklyLessons: days,
      recentLessons: [],
    };
  }
}

export default async function DashboardPage() {
  const session = await getServerSession();
  const data = await getDashboardData();

  if (session?.role === "student") {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading as="h1" size="xl">
              My lessons 👋
            </Heading>
            <p className="text-muted mt-1">
              Welcome, {session.name}! Pick a lesson below — your learning supports will turn on automatically.
            </p>
          </div>
          <Link
            href="/snap"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch shadow-sm transition-colors"
          >
            📸 Snap &amp; Learn
          </Link>
        </div>

        {data.recentLessons.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-base font-semibold text-foreground">
              No lessons are ready yet. Ask your teacher to add a lesson.
            </p>
          </Card>
        ) : (
          <ul role="list" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recentLessons.map((lesson) => (
              <li key={lesson.id}>
                <Card as="article" className="p-6 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <Heading as="h2" size="md">
                      {lesson.title}
                    </Heading>
                    <p className="text-xs text-muted">
                      {lesson.subject} · {lesson.grade}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border-soft flex justify-end">
                    <Link
                      href={`/lessons/${lesson.id}`}
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch transition-colors"
                    >
                      Start lesson →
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

  const maxCount = Math.max(1, ...data.weeklyLessons.map((d) => d.count));
  const weekTotal = data.weeklyLessons.reduce((s, d) => s + d.count, 0);
  const activeDays = data.weeklyLessons.filter((d) => d.count > 0).length;

  const stats = [
    {
      id: "lessons",
      label: "Lessons Created",
      value: data.lessonCount,
      icon: "📚",
      badge: { label: `${weekTotal} this week`, variant: "accent" as const },
    },
    {
      id: "students",
      label: "Students",
      value: data.studentCount,
      icon: "👩‍🎓",
      badge: { label: "Demo Community School", variant: "muted" as const },
    },
    {
      id: "concepts",
      label: "Concepts Understood",
      value: data.avgUnderstood,
      icon: "✅",
      badge: { label: "avg quiz score", variant: "accent" as const },
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Heading as="h1" size="xl">
            Welcome back, {session?.name || "Teacher"} 👋
          </Heading>
          <p className="text-muted mt-1">
            One lesson. Every child. Their own way to understand.
          </p>
        </div>

        <Link
          href="/lessons/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-primary text-primary-fg hover:bg-primary-hover min-h-touch shadow-sm transition-colors"
        >
          + New lesson
        </Link>
      </div>

      {!data.dbConnected && (
        <div
          role="note"
          className="p-4 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-sm"
        >
          Database is not connected yet. Start XAMPP MySQL and visit{" "}
          <code className="font-mono">/api/setup</code> to initialize your data.
        </div>
      )}

      {/* First-run 3-step guide */}
      <Card as="section" aria-labelledby="quickstart-heading" className="p-6 space-y-4">
        <Heading as="h2" size="sm" id="quickstart-heading">
          How it works — 3 quick steps
        </Heading>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <li>
            <Link
              href="/lessons/new"
              className="flex flex-col gap-1 p-4 rounded-2xl bg-background border border-border-soft hover:bg-border-soft transition-colors h-full"
            >
              <span className="text-xs font-bold uppercase text-accent">Step 1</span>
              <span className="text-base font-bold text-foreground">Add a lesson →</span>
              <span className="text-xs text-muted">
                Paste text, upload a PDF, or scan a textbook photo.
              </span>
            </Link>
          </li>
          <li>
            <Link
              href="/students"
              className="flex flex-col gap-1 p-4 rounded-2xl bg-background border border-border-soft hover:bg-border-soft transition-colors h-full"
            >
              <span className="text-xs font-bold uppercase text-accent">Step 2</span>
              <span className="text-base font-bold text-foreground">Choose a student →</span>
              <span className="text-xs text-muted">
                Pick supports like Read, Listen, See, or High Contrast.
              </span>
            </Link>
          </li>
          <li>
            <Link
              href={
                data.recentLessons.length > 0
                  ? `/lessons/${data.recentLessons[0].id}`
                  : "/lessons/new"
              }
              className="flex flex-col gap-1 p-4 rounded-2xl bg-background border border-border-soft hover:bg-border-soft transition-colors h-full"
            >
              <span className="text-xs font-bold uppercase text-accent">Step 3</span>
              <span className="text-base font-bold text-foreground">Open a learning mode →</span>
              <span className="text-xs text-muted">
                Learn via Read, Listen, See, or Practice — no timers.
              </span>
            </Link>
          </li>
        </ol>
      </Card>

      {/* Stats row */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 stats-grid"
        role="list"
        aria-label="Overview statistics"
      >
        {stats.map((stat) => (
          <div key={stat.id} role="listitem">
            <Card className="p-6 flex flex-col gap-3" as="article">
              <div className="flex items-start justify-between">
                <span className="text-3xl" aria-hidden="true" role="img">
                  {stat.icon}
                </span>
                <Badge variant={stat.badge.variant}>{stat.badge.label}</Badge>
              </div>
              <p className="text-4xl font-bold text-foreground leading-none">
                {stat.value}
              </p>
              <p className="text-sm text-muted font-medium">{stat.label}</p>
            </Card>
          </div>
        ))}
      </div>

      {/* Chart + recent lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6" as="section" aria-labelledby="chart-heading">
          <Heading as="h2" size="sm" id="chart-heading" className="mb-1">
            Lessons this week
          </Heading>
          <p className="text-sm text-muted mb-5">
            {weekTotal} {weekTotal === 1 ? "lesson" : "lessons"} created across{" "}
            {activeDays} {activeDays === 1 ? "day" : "days"} in the last 7 days.
          </p>

          <div
            aria-hidden="true"
            className="flex items-end gap-3 h-32"
            role="presentation"
          >
            {data.weeklyLessons.map(({ day, count }, idx) => {
              const heightPct = Math.round((count / maxCount) * 100);
              return (
                <div
                  key={`${day}-${idx}`}
                  className="flex flex-col items-center gap-1 flex-1"
                >
                  {count > 0 && (
                    <span className="text-xs font-semibold text-muted">
                      {count}
                    </span>
                  )}
                  <div
                    className="bar-chart-bar w-full"
                    style={{
                      height: `${Math.max(heightPct, count === 0 ? 0 : 8)}%`,
                    }}
                  />
                  <span className="text-xs text-muted">{day}</span>
                </div>
              );
            })}
          </div>

          <details className="mt-5">
            <summary className="text-xs text-muted cursor-pointer hover:text-foreground underline underline-offset-2 w-fit">
              Show as data table
            </summary>
            <div className="overflow-x-auto mt-3">
              <table className="text-sm w-full border-collapse">
                <caption className="sr-only">
                  Number of lessons created each day over the last 7 days
                </caption>
                <thead>
                  <tr>
                    {data.weeklyLessons.map(({ day }, idx) => (
                      <th
                        key={`${day}-${idx}`}
                        scope="col"
                        className="px-3 py-1.5 text-left text-xs font-semibold text-muted border-b border-border-soft"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {data.weeklyLessons.map(({ day, count }, idx) => (
                      <td
                        key={`${day}-${idx}`}
                        className="px-3 py-2 text-foreground font-medium border-b border-border-soft"
                      >
                        {count}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </Card>

        <Card className="p-6" as="section" aria-labelledby="recent-heading">
          <div className="flex items-center justify-between mb-5">
            <Heading as="h2" size="sm" id="recent-heading">
              Recent lessons
            </Heading>
            <Link
              href="/lessons/new"
              className="text-sm text-accent font-medium underline underline-offset-2 hover:text-accent-hover"
            >
              Add lesson
            </Link>
          </div>

          {data.recentLessons.length === 0 ? (
            <p className="text-sm text-muted">
              No lessons yet. Click &ldquo;+ New lesson&rdquo; to create your first inclusive lesson.
            </p>
          ) : (
            <ul role="list" className="flex flex-col divide-y divide-border-soft">
              {data.recentLessons.map((lesson) => (
                <li key={lesson.id} className="py-3 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {lesson.title}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {lesson.subject} · {lesson.grade} ·{" "}
                      <time dateTime={lesson.created_at}>
                        {new Date(lesson.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                        })}
                      </time>
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <Badge
                      variant={lesson.materials_ready ? "accent" : "warning"}
                      icon={lesson.materials_ready ? "✓" : "⏳"}
                    >
                      {lesson.materials_ready ? "Ready" : "Draft"}
                    </Badge>

                    <Link
                      href={`/lessons/${lesson.id}`}
                      className="text-xs text-accent font-medium underline underline-offset-2 hover:text-accent-hover"
                      aria-label={`Open lesson: ${lesson.title}`}
                    >
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
