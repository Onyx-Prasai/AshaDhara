/**
 * src/app/api/setup/route.ts
 *
 * GET /api/setup
 * ─────────────
 * Idempotent bootstrap: creates all tables (IF NOT EXISTS) and seeds:
 *   • 1 demo teacher  (users)
 *   • 1 demo class    (classes  — "Grade 5 Science")
 *   • 1 demo student  (students — pseudonym "Aarav")
 *
 * Safe to call multiple times — uses INSERT IGNORE / ON DUPLICATE KEY.
 *
 * ⚠️  DELETE OR PROTECT THIS ROUTE BEFORE ANY REAL DEPLOYMENT.
 */

import { NextResponse } from "next/server";
import pool from "@/lib/db";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export const dynamic = "force-dynamic";

export async function GET() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // ── 1. Create tables ────────────────────────────────────────────────────

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        name         VARCHAR(120)     NOT NULL,
        email        VARCHAR(255)     NOT NULL,
        role         ENUM('teacher','admin') NOT NULL DEFAULT 'teacher',
        password_hash VARCHAR(255)   NOT NULL DEFAULT '',
        is_demo      TINYINT(1)       NOT NULL DEFAULT 0,
        created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS classes (
        id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        teacher_id   INT UNSIGNED     NOT NULL,
        name         VARCHAR(120)     NOT NULL,
        created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT fk_class_teacher FOREIGN KEY (teacher_id)
          REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS lessons (
        id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        class_id      INT UNSIGNED     NOT NULL,
        teacher_id    INT UNSIGNED     NOT NULL,
        title         VARCHAR(255)     NOT NULL,
        subject       VARCHAR(120)     NOT NULL DEFAULT '',
        grade         VARCHAR(20)      NOT NULL DEFAULT '',
        source_type   ENUM('paste','pdf','photo') NOT NULL DEFAULT 'paste',
        original_text LONGTEXT         NOT NULL,
        language      VARCHAR(10)      NOT NULL DEFAULT 'en',
        created_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP
                                         ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT fk_lesson_class   FOREIGN KEY (class_id)
          REFERENCES classes(id) ON DELETE CASCADE,
        CONSTRAINT fk_lesson_teacher FOREIGN KEY (teacher_id)
          REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS materials (
        id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        lesson_id    INT UNSIGNED     NOT NULL,
        type         ENUM(
                       'easy_read','listen','visual',
                       'quiz','teacher_plan','iep_draft'
                     ) NOT NULL,
        content      JSON             NOT NULL,
        generated_at DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_material_type (lesson_id, type),
        CONSTRAINT fk_material_lesson FOREIGN KEY (lesson_id)
          REFERENCES lessons(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS students (
        id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        class_id    INT UNSIGNED     NOT NULL,
        pseudonym   VARCHAR(80)      NOT NULL,
        needs       JSON             NOT NULL DEFAULT (JSON_ARRAY()),
        preferences JSON             NOT NULL DEFAULT (JSON_OBJECT()),
        created_at  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT fk_student_class FOREIGN KEY (class_id)
          REFERENCES classes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS ieps (
        id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        student_id  INT UNSIGNED     NOT NULL,
        content     JSON             NOT NULL,
        updated_at  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP
                                       ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_iep_student (student_id),
        CONSTRAINT fk_iep_student FOREIGN KEY (student_id)
          REFERENCES students(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS progress (
        id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
        student_id  INT UNSIGNED     NOT NULL,
        lesson_id   INT UNSIGNED     NOT NULL,
        mode        ENUM(
                      'easy_read','listen','visual',
                      'quiz','teacher_plan','iep_draft'
                    ) NOT NULL,
        score       TINYINT UNSIGNED     NULL,
        hints_used  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        created_at  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT fk_progress_student FOREIGN KEY (student_id)
          REFERENCES students(id) ON DELETE CASCADE,
        CONSTRAINT fk_progress_lesson  FOREIGN KEY (lesson_id)
          REFERENCES lessons(id) ON DELETE CASCADE,
        INDEX idx_progress_student_lesson (student_id, lesson_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // ── 2. Seed demo teacher ────────────────────────────────────────────────
    const [teacherResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, role, password_hash, is_demo)
       VALUES ('Demo Teacher', 'demo@aashadhara.local', 'teacher', '', 1)
       ON DUPLICATE KEY UPDATE is_demo = 1`
    );

    // Retrieve the teacher id whether it was inserted or already existed
    const [[teacherRow]] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM users WHERE email = 'demo@aashadhara.local' LIMIT 1`
    );
    const teacherId = Number(teacherRow.id);

    // ── 3. Seed demo class ──────────────────────────────────────────────────
    await conn.execute(
      `INSERT IGNORE INTO classes (id, teacher_id, name)
       VALUES (1, ?, 'Grade 5 Science')`,
      [teacherId]
    );

    const [[classRow]] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM classes WHERE teacher_id = ? AND name = 'Grade 5 Science' LIMIT 1`,
      [teacherId]
    );
    const classId = Number(classRow.id);

    // ── 4. Seed 3 demo students (Aarav, Sita, Ramesh) ──────────────────────
    const demoStudents = [
      {
        pseudonym: "Aarav",
        needs: ["very_short_sentences", "word_meanings", "extra_time_no_timers"],
        preferences: {
          grade: "Grade 5",
          strengths: "Curious about nature and loves hands-on experiments.",
          current_challenge: "Long paragraphs feel tiring to read.",
          preferred_mode: "read",
          teacher_notes: "Prefers one sentence at a time with key word cards.",
        },
      },
      {
        pseudonym: "Sita",
        needs: ["listening", "calm_screen", "extra_time_no_timers"],
        preferences: {
          grade: "Grade 5",
          strengths: "Remembers stories well when spoken aloud.",
          current_challenge: "Busy screens with many boxes are distracting.",
          preferred_mode: "listen",
          teacher_notes: "Uses headphones in class with Focus mode on.",
        },
      },
      {
        pseudonym: "Ramesh",
        needs: ["pictures_steps", "large_high_contrast", "keyboard_only"],
        preferences: {
          grade: "Grade 5",
          strengths: "Great at explaining diagrams and step-by-step sequences.",
          current_challenge: "Small text is hard to see clearly.",
          preferred_mode: "see",
          teacher_notes: "Navigates with keyboard only; prefers high contrast.",
        },
      },
    ];

    for (const s of demoStudents) {
      await conn.execute(
        `INSERT INTO students (class_id, pseudonym, needs, preferences)
         SELECT ?, ?, ?, ?
         WHERE NOT EXISTS (
           SELECT 1 FROM students WHERE class_id = ? AND pseudonym = ?
         )`,
        [
          classId,
          s.pseudonym,
          JSON.stringify(s.needs),
          JSON.stringify(s.preferences),
          classId,
          s.pseudonym,
        ]
      );
    }

    const [studentRows] = await conn.execute<RowDataPacket[]>(
      `SELECT id, pseudonym FROM students WHERE class_id = ? ORDER BY id ASC`,
      [classId]
    );

    await conn.commit();

    return NextResponse.json({
      ok: true,
      message: "Database tables created and demo data seeded.",
      seed: {
        teacher: { id: teacherId, email: "demo@aashadhara.local" },
        class: { id: classId, name: "Grade 5 Science" },
        students: studentRows.map((r) => ({ id: r.id, pseudonym: r.pseudonym })),
        newTeacherInserted: teacherResult.affectedRows === 1,
      },
    });
  } catch (err: unknown) {
    await conn.rollback();
    const message = err instanceof Error ? err.message : String(err);
    console.error("[/api/setup]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  } finally {
    conn.release();
  }
}
