/**
 * src/components/admin/AdminDashboard.tsx
 *
 * Admin-only management dashboard:
 *   - Usage summary (lessons created, AI generations, progress sessions)
 *   - User list (create, disable/enable, reset password)
 *   - Classes list
 *   - AI safety log (flagged outputs from post-checks)
 *   - Student data-deletion tool
 */
"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Card, Heading, Button, Badge, Select } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  is_demo: number;
  is_active: number;
}

interface ClassRow {
  id: number;
  name: string;
  teacher_name: string | null;
  student_count: number;
}

interface SafetyLogItem {
  material_id: number;
  lesson_id: number;
  lesson_title: string;
  type: string;
  flag: string;
  generated_at: string;
}

interface AdminData {
  users: UserRow[];
  classes: ClassRow[];
  students: { id: number; pseudonym: string }[];
  usage: {
    lessons_created: number;
    ai_generations: number;
    progress_sessions: number;
  };
  safety_log: SafetyLogItem[];
  a11y_scan?: {
    checked: boolean;
    issues_count: number;
    issues: { file: string; issue: string }[];
  };
}

export default function AdminDashboard() {
  const { announce } = useAnnounce();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create user form
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"student" | "teacher" | "admin">("teacher");
  const [newPassword, setNewPassword] = useState("");

  // Reset password state
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");

  // Student delete tool
  const [deleteStudentId, setDeleteStudentId] = useState<string>("");

  const loadAdmin = useCallback(async () => {
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Could not load admin dashboard.");
        return;
      }
      setData(json);
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          role: newRole,
          password: newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Could not create user.");
        announce(json.error || "Could not create user.", "assertive");
        return;
      }
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      await loadAdmin();
      announce("User account created.");
    } catch {
      setError("Could not create user.");
    }
  }

  async function handleToggleActive(user: UserRow) {
    const nextActive = Number(user.is_active) === 0;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, is_active: nextActive }),
    });
    if (res.ok) {
      await loadAdmin();
      announce(`${user.name} ${nextActive ? "enabled" : "disabled"}.`);
    }
  }

  async function handleResetPassword(userId: number) {
    if (resetPasswordVal.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: userId, new_password: resetPasswordVal }),
    });
    if (res.ok) {
      setResetUserId(null);
      setResetPasswordVal("");
      announce("Password updated.");
    }
  }

  async function handleDeleteStudent() {
    if (!deleteStudentId) return;
    const res = await fetch(`/api/students/${deleteStudentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDeleteStudentId("");
      await loadAdmin();
      announce("Student profile and associated data deleted.");
    }
  }

  if (loading) {
    return (
      <p className="text-muted" role="status">
        Loading admin dashboard...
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

  const inputBase =
    "w-full rounded-xl px-3 py-2 bg-surface text-foreground border border-border text-sm min-h-touch";

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm">
          {error}
        </div>
      )}

      {/* Usage Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stats-grid">
        <Card as="article" className="p-6 space-y-1">
          <p className="text-3xl font-bold text-foreground">
            {data?.usage.lessons_created ?? 0}
          </p>
          <p className="text-sm text-muted">Lessons created</p>
        </Card>
        <Card as="article" className="p-6 space-y-1">
          <p className="text-3xl font-bold text-foreground">
            {data?.usage.ai_generations ?? 0}
          </p>
          <p className="text-sm text-muted">Saved AI materials</p>
        </Card>
        <Card as="article" className="p-6 space-y-1">
          <p className="text-3xl font-bold text-foreground">
            {data?.usage.progress_sessions ?? 0}
          </p>
          <p className="text-sm text-muted">Student learning sessions</p>
        </Card>
      </div>

      {/* Users Management */}
      <Card as="section" aria-labelledby="admin-users-heading" className="p-6 space-y-5">
        <Heading as="h2" size="md" id="admin-users-heading">
          Users
        </Heading>

        <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end p-4 rounded-2xl bg-background border border-border-soft">
          <div className="flex flex-col gap-1">
            <label htmlFor="new-user-name" className="text-xs font-semibold text-foreground">
              Name
            </label>
            <input
              id="new-user-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className={inputBase}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="new-user-email" className="text-xs font-semibold text-foreground">
              Email
            </label>
            <input
              id="new-user-email"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className={inputBase}
            />
          </div>
          <Select
            id="new-user-role"
            label="Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as "student" | "teacher" | "admin")}
          >
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </Select>
          <div className="flex flex-col gap-1">
            <label htmlFor="new-user-pass" className="text-xs font-semibold text-foreground">
              Password (min 6)
            </label>
            <input
              id="new-user-pass"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputBase}
            />
          </div>
          <div className="sm:col-span-4 flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              + Create user
            </Button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">All users in Demo Community School</caption>
            <thead>
              <tr>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Name
                </th>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Email
                </th>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Role
                </th>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 text-right text-xs font-semibold text-muted border-b border-border-soft">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.users ?? []).map((u) => {
                const active = Number(u.is_active) !== 0;
                return (
                  <tr key={u.id}>
                    <th scope="row" className="px-3 py-2.5 text-left font-medium text-foreground border-b border-border-soft">
                      {u.name}
                    </th>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted border-b border-border-soft">
                      {u.email}
                    </td>
                    <td className="px-3 py-2.5 text-foreground border-b border-border-soft capitalize">
                      {u.role}
                    </td>
                    <td className="px-3 py-2.5 border-b border-border-soft">
                      <Badge variant={active ? "accent" : "danger"}>
                        {active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right border-b border-border-soft space-x-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleToggleActive(u)}
                      >
                        {active ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setResetUserId(resetUserId === u.id ? null : u.id);
                          setResetPasswordVal("");
                        }}
                      >
                        Reset password
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {resetUserId !== null && (
          <div className="p-4 rounded-2xl bg-background border border-border-soft flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <label htmlFor="reset-pw-input" className="text-xs font-semibold text-foreground">
                New password for user #{resetUserId}
              </label>
              <input
                id="reset-pw-input"
                type="password"
                value={resetPasswordVal}
                onChange={(e) => setResetPasswordVal(e.target.value)}
                className={inputBase}
              />
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => handleResetPassword(resetUserId)}
            >
              Save password
            </Button>
          </div>
        )}
      </Card>

      {/* Classes & Student Data Deletion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card as="section" aria-labelledby="admin-classes-heading" className="p-6 space-y-3">
          <Heading as="h2" size="sm" id="admin-classes-heading">
            Classes
          </Heading>
          <ul role="list" className="divide-y divide-border-soft text-sm">
            {(data?.classes ?? []).map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{c.name}</span>
                <Badge variant="muted">{c.student_count} students</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card as="section" aria-labelledby="admin-delete-heading" className="p-6 space-y-3">
          <Heading as="h2" size="sm" id="admin-delete-heading">
            Data Deletion Tool (Student)
          </Heading>
          <p className="text-xs text-muted">
            Permanently remove a student&rsquo;s profile, IEP drafts, and progress rows.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <Select
                id="admin-delete-student"
                label="Choose student"
                value={deleteStudentId}
                onChange={(e) => setDeleteStudentId(e.target.value)}
              >
                <option value="">Select a student...</option>
                {(data?.students ?? []).map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.pseudonym}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={!deleteStudentId}
              onClick={handleDeleteStudent}
            >
              Delete student data
            </Button>
          </div>
        </Card>
      </div>

      {/* AI Safety Log & Automated Accessibility Scan */}
      <Card as="section" aria-labelledby="admin-safety-heading" className="p-6 space-y-4">
        <Heading as="h2" size="sm" id="admin-safety-heading">
          AI Safety &amp; Accessibility Log
        </Heading>
        {!data?.safety_log || data.safety_log.length === 0 ? (
          <p className="text-sm text-muted">
            ✓ No AI outputs currently flagged by post-checks (long sentences, grounding warnings, or banned words).
          </p>
        ) : (
          <ul role="list" className="divide-y divide-border-soft text-sm">
            {data.safety_log.map((item, idx) => (
              <li key={`${item.material_id}-${idx}`} className="py-2.5 space-y-1">
                <p className="font-semibold text-foreground">
                  {item.lesson_title} ({item.type})
                </p>
                <p className="text-xs text-danger">{item.flag}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-3 border-t border-border-soft space-y-2">
          <h3 className="text-sm font-bold text-foreground">
            Automated Accessibility Scan (alt text, labels, lang, empty buttons)
          </h3>
          {data?.a11y_scan && data.a11y_scan.issues_count === 0 ? (
            <p className="text-sm text-accent font-medium">
              ✓ 0 accessibility issues found across src/ components and pages.
            </p>
          ) : (
            <ul role="list" className="list-disc pl-5 text-xs text-danger space-y-1">
              {(data?.a11y_scan?.issues ?? []).map((iss, idx) => (
                <li key={idx}>
                  <span className="font-mono">{iss.file}</span>: {iss.issue}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
