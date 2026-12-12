/**
 * src/app/api/admin/route.ts
 *
 * GET /api/admin — Admin-only overview:
 *   - users list (no password_hash returned!)
 *   - classes list
 *   - usage summary (lessons, materials/AI generations, students, progress)
 *   - AI safety log (materials with easy_read warnings or quiz grounding_warning)
 */

import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface A11yIssue {
  file: string;
  issue: string;
}

function scanDirectoryForA11y(dir: string, issues: A11yIssue[], rootDir: string) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirectoryForA11y(full, issues, rootDir);
    } else if (entry.isFile() && entry.name.endsWith(".tsx")) {
      const content = fs.readFileSync(full, "utf8");
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");

      // 1. Check <img> without alt=
      const imgTags = content.match(/<img\b[^>]*>/g) ?? [];
      for (const tag of imgTags) {
        if (!/\balt\s*=/.test(tag)) {
          issues.push({ file: rel, issue: "<img> tag missing alt attribute" });
        }
      }

      // 2. Check empty <button>...</button>
      const emptyBtns = content.match(/<button\b[^>]*>\s*<\/button>/g) ?? [];
      for (const btn of emptyBtns) {
        if (!/aria-label\s*=/.test(btn)) {
          issues.push({ file: rel, issue: "Empty <button> without aria-label" });
        }
      }

      // 3. Check layout.tsx has lang= on <html>
      if (rel === "src/app/layout.tsx" && !/<html[^>]*\blang\s*=/.test(content)) {
        issues.push({ file: rel, issue: "<html> tag missing lang attribute" });
      }
    }
  }
}

function parseJson(val: unknown): Record<string, unknown> {
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (val && typeof val === "object") return val as Record<string, unknown>;
  return {};
}

export async function GET() {
  const { errorResponse } = await requireApiSession(["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const [users] = await pool.execute<RowDataPacket[]>(
      `SELECT id, name, email, role, is_demo, is_active, created_at
       FROM users
       ORDER BY FIELD(role, 'admin', 'teacher', 'student'), id ASC`
    );

    const [classes] = await pool.execute<RowDataPacket[]>(
      `SELECT c.id, c.name, u.name AS teacher_name,
              COUNT(DISTINCT s.id) AS student_count
       FROM classes c
       LEFT JOIN users u ON c.teacher_id = u.id
       LEFT JOIN students s ON s.class_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    );

    const [students] = await pool.execute<RowDataPacket[]>(
      `SELECT id, pseudonym FROM students ORDER BY id ASC`
    );

    const [[lessonCnt]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM lessons`
    );
    const [[materialCnt]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM materials`
    );
    const [[progressCnt]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM progress`
    );

    // Scan materials for any flagged warnings from post-checks
    const [matRows] = await pool.execute<RowDataPacket[]>(
      `SELECT m.id, m.lesson_id, l.title AS lesson_title, m.type, m.content, m.generated_at
       FROM materials m
       JOIN lessons l ON m.lesson_id = l.id
       ORDER BY m.generated_at DESC`
    );

    const safetyLog: Array<{
      material_id: number;
      lesson_id: number;
      lesson_title: string;
      type: string;
      flag: string;
      generated_at: string;
    }> = [];

    for (const m of matRows) {
      const content = parseJson(m.content);
      if (Array.isArray(content.warnings) && content.warnings.length > 0) {
        for (const w of content.warnings) {
          safetyLog.push({
            material_id: Number(m.id),
            lesson_id: Number(m.lesson_id),
            lesson_title: String(m.lesson_title),
            type: String(m.type),
            flag: String(w),
            generated_at: new Date(m.generated_at).toISOString(),
          });
        }
      }
      if (typeof content.grounding_warning === "string" && content.grounding_warning.trim()) {
        safetyLog.push({
          material_id: Number(m.id),
          lesson_id: Number(m.lesson_id),
          lesson_title: String(m.lesson_title),
          type: String(m.type),
          flag: content.grounding_warning,
          generated_at: new Date(m.generated_at).toISOString(),
        });
      }
    }

    const a11yIssues: A11yIssue[] = [];
    const rootDir = process.cwd();
    scanDirectoryForA11y(path.join(rootDir, "src"), a11yIssues, rootDir);

    return NextResponse.json({
      ok: true,
      users,
      classes,
      students,
      usage: {
        lessons_created: Number(lessonCnt?.cnt ?? 0),
        ai_generations: Number(materialCnt?.cnt ?? 0),
        progress_sessions: Number(progressCnt?.cnt ?? 0),
      },
      safety_log: safetyLog,
      a11y_scan: {
        checked: true,
        issues_count: a11yIssues.length,
        issues: a11yIssues,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[GET /api/admin]", msg);
    return NextResponse.json(
      { ok: false, error: "Could not load admin dashboard." },
      { status: 500 }
    );
  }
}
