-- ============================================================
--  AashaDhara — Database Schema
--  Engine: MySQL 8.x (InnoDB, utf8mb4)
--  Run once: mysql -u root aashadhara < db/schema.sql
-- ============================================================

-- Make sure we're in the right database
CREATE DATABASE IF NOT EXISTS aashadhara
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aashadhara;

-- ── users ────────────────────────────────────────────────────
-- role: 'teacher' | 'admin'
-- password_hash: empty string for the demo account (password-less)
CREATE TABLE IF NOT EXISTS users (
  id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  name         VARCHAR(120)     NOT NULL,
  email        VARCHAR(255)     NOT NULL UNIQUE,
  role         ENUM('student','teacher','admin') NOT NULL DEFAULT 'teacher',
  password_hash VARCHAR(255)   NOT NULL DEFAULT '',
  is_demo      TINYINT(1)       NOT NULL DEFAULT 0,
  is_active    TINYINT(1)       NOT NULL DEFAULT 1,
  created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── classes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS classes (
  id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  teacher_id   INT UNSIGNED     NOT NULL,
  name         VARCHAR(120)     NOT NULL,         -- e.g. "Grade 5 Science"
  created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_class_teacher FOREIGN KEY (teacher_id)
    REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── lessons ──────────────────────────────────────────────────
-- source_type: 'paste' | 'pdf' | 'photo'
-- language: BCP-47 code, e.g. 'en', 'hi'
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── materials ────────────────────────────────────────────────
-- type: 'easy_read' | 'listen' | 'visual' | 'quiz' | 'teacher_plan' | 'iep_draft'
-- content: JSON blob produced by the AI, structure varies per type
CREATE TABLE IF NOT EXISTS materials (
  id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  lesson_id   INT UNSIGNED     NOT NULL,
  type        ENUM(
                'easy_read',
                'listen',
                'visual',
                'quiz',
                'teacher_plan',
                'iep_draft'
              ) NOT NULL,
  content     JSON             NOT NULL,
  generated_at DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_material_lesson FOREIGN KEY (lesson_id)
    REFERENCES lessons(id) ON DELETE CASCADE,
  -- One material of each type per lesson
  UNIQUE KEY uq_material_type (lesson_id, type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── students ─────────────────────────────────────────────────
-- pseudonym: no real names stored (privacy-first)
-- needs: JSON array of learning need tags, e.g. ["dyslexia_friendly","large_text"]
-- preferences: JSON object, e.g. {"defaultMode":"listen","fontSize":"lg"}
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── ieps ─────────────────────────────────────────────────────
-- One IEP per student (upsertable). content is a JSON draft for the teacher.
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── progress ─────────────────────────────────────────────────
-- mode: which material type the student used
-- score: 0–100 or NULL if not a quiz session
-- hints_used: count of hints the student asked for during a quiz
CREATE TABLE IF NOT EXISTS progress (
  id          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  student_id  INT UNSIGNED     NOT NULL,
  lesson_id   INT UNSIGNED     NOT NULL,
  mode        ENUM(
                'easy_read',
                'listen',
                'visual',
                'quiz',
                'teacher_plan',
                'iep_draft'
              ) NOT NULL,
  score       TINYINT UNSIGNED     NULL,       -- 0-100, NULL when not a quiz
  hints_used  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_progress_student FOREIGN KEY (student_id)
    REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_lesson  FOREIGN KEY (lesson_id)
    REFERENCES lessons(id) ON DELETE CASCADE,
  INDEX idx_progress_student_lesson (student_id, lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
