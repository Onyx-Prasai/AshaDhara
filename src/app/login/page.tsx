/**
 * src/app/login/page.tsx
 *
 * Accessible login page:
 *   - ONE form with real radio buttons for role (Student, Teacher, Admin)
 *   - Email/username, password, "Show password" checkbox, Sign in button
 *   - Error summary linked with aria-describedby; focus moves to error on fail
 *   - Never reveals which field was wrong
 *   - Row of 3 "Continue as demo student / teacher / admin" buttons
 *   - "Demo accounts" box
 */
"use client";

import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Heading, Card, Button, Badge } from "@/components/ui";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { UserRole } from "@/lib/auth";

const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@demo-school.local", password: "demo-admin" },
  { role: "Teacher 1", email: "teacher1@demo-school.local", password: "demo-teacher" },
  { role: "Teacher 2", email: "teacher2@demo-school.local", password: "demo-teacher" },
  {
    role: "Student (Aarav)",
    email: "aarav@demo-school.local",
    password: "demo-student",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { announce } = useAnnounce();

  const [role, setRole] = useState<UserRole>("teacher");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);

  const errorSummaryRef = useRef<HTMLDivElement>(null);

  function showError(msg: string) {
    setErrorMsg(msg);
    announce(msg, "assertive");
    setTimeout(() => {
      errorSummaryRef.current?.focus();
    }, 40);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password) {
      showError("Please enter both your email and password, then try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        showError(
          data.error ||
            "The email, password, or role did not match. Please check and try again."
        );
        setIsSubmitting(false);
        return;
      }

      window.dispatchEvent(new Event("aashadhara-auth-change"));
      announce(`Signed in as ${data.user.name} (${data.user.role}).`);
      router.push(data.user.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      showError("Could not connect to the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  async function handleDemoContinue(demoRole: UserRole) {
    setErrorMsg("");
    setDemoLoadingRole(demoRole);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: demoRole }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showError(data.error || "Could not start demo session.");
        setDemoLoadingRole(null);
        return;
      }
      window.dispatchEvent(new Event("aashadhara-auth-change"));
      announce(`Signed in as demo ${demoRole}.`);
      router.push(demoRole === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      showError("Could not connect to the server.");
      setDemoLoadingRole(null);
    }
  }

  const inputBase =
    "w-full rounded-xl px-3.5 py-2.5 bg-surface text-foreground border border-border text-sm min-h-touch placeholder:text-muted";

  return (
    <div className="max-w-xl mx-auto space-y-6 py-4">
      <div>
        <Heading as="h1" size="xl">
          Sign in to AashaDhara
        </Heading>
        <p className="text-muted mt-1">
          One lesson. Every child. Their own way to understand.
        </p>
      </div>

      {/* Main Login Form */}
      <Card className="p-6 space-y-5">
        {errorMsg && (
          <div
            id="login-error-summary"
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger text-sm font-semibold focus:outline-none"
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Role radio buttons */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-foreground">
              Who is signing in?
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "student", label: "Student", icon: "🎒" },
                  { value: "teacher", label: "Teacher", icon: "👩‍🏫" },
                  { value: "admin", label: "Admin", icon: "🛡️" },
                ] as const
              ).map((opt) => {
                const selected = role === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={clsx(
                      "flex items-center justify-center gap-2 p-3 rounded-2xl border cursor-pointer min-h-touch text-sm transition-colors",
                      selected
                        ? "border-accent bg-accent-soft text-foreground font-semibold"
                        : "border-border bg-surface text-foreground hover:bg-border-soft"
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={opt.value}
                      checked={selected}
                      onChange={() => setRole(opt.value)}
                      className="h-4 w-4 accent-accent shrink-0"
                    />
                    <span aria-hidden="true">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-email" className="text-sm font-medium text-foreground">
              Email or username
            </label>
            <input
              id="login-email"
              type="text"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. teacher1@demo-school.local"
              aria-invalid={!!errorMsg}
              aria-describedby={errorMsg ? "login-error-summary" : undefined}
              className={inputBase}
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!errorMsg}
              aria-describedby={errorMsg ? "login-error-summary" : undefined}
              className={inputBase}
            />
          </div>

          {/* Show password checkbox */}
          <label className="inline-flex items-center gap-2.5 cursor-pointer min-h-touch text-sm text-foreground">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Show password
          </label>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSubmitting || demoLoadingRole !== null}
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </Card>

      {/* Demo quick-continue row */}
      <Card as="section" aria-labelledby="demo-quick-heading" className="p-6 space-y-3">
        <Heading as="h2" size="sm" id="demo-quick-heading">
          Quick Demo Sign-In (No auto-login)
        </Heading>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={demoLoadingRole !== null}
            onClick={() => handleDemoContinue("student")}
          >
            {demoLoadingRole === "student" ? "Opening..." : "Continue as demo student"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={demoLoadingRole !== null}
            onClick={() => handleDemoContinue("teacher")}
          >
            {demoLoadingRole === "teacher" ? "Opening..." : "Continue as demo teacher"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={demoLoadingRole !== null}
            onClick={() => handleDemoContinue("admin")}
          >
            {demoLoadingRole === "admin" ? "Opening..." : "Continue as demo admin"}
          </Button>
        </div>
      </Card>

      {/* Demo accounts box */}
      <Card as="section" aria-labelledby="demo-accounts-heading" className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Heading as="h2" size="sm" id="demo-accounts-heading">
            Demo accounts
          </Heading>
          <Badge variant="warning" icon="🧪">
            Synthetic demo data
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Demo account credentials</caption>
            <thead>
              <tr>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Role
                </th>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Email
                </th>
                <th scope="col" className="px-3 py-2 text-left text-xs font-semibold text-muted border-b border-border-soft">
                  Password
                </th>
              </tr>
            </thead>
            <tbody>
              {DEMO_ACCOUNTS.map((acc) => (
                <tr key={acc.role}>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-foreground border-b border-border-soft">
                    {acc.role}
                  </th>
                  <td className="px-3 py-2 font-mono text-xs text-foreground border-b border-border-soft">
                    {acc.email}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-muted border-b border-border-soft">
                    {acc.password}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
