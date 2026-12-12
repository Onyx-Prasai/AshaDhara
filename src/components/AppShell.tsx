/**
 * src/components/AppShell.tsx
 *
 * Client-side application shell:
 *   - Tracks current session user via /api/auth/me
 *   - SkipLink, Sidebar (role-aware), Header (user + logout), Main, Footer
 *   - Announcer, AccessibilityPanel, KeyboardHelpDialog
 */
"use client";

import Link from "next/link";
import { useState, useCallback, useEffect, type ReactNode } from "react";

import { AnnounceContext, type AnnouncePriority } from "@/contexts/AnnounceContext";
import { useA11ySettings } from "@/hooks/useA11ySettings";
import type { SessionUser } from "@/lib/auth";

import SkipLink from "@/components/layout/SkipLink";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import Announcer from "@/components/layout/Announcer";
import AccessibilityPanel from "@/components/AccessibilityPanel";
import KeyboardHelpDialog from "@/components/KeyboardHelpDialog";

interface AppShellProps {
  children: ReactNode;
}

interface AnnouncementState {
  message: string;
  key: number;
}

export default function AppShell({ children }: AppShellProps) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const { settings, updateSettings } = useA11ySettings(user?.email ?? null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [a11yPanelOpen, setA11yPanelOpen] = useState(false);
  const [keyboardHelpOpen, setKeyboardHelpOpen] = useState(false);

  const [polite, setPolite] = useState<AnnouncementState>({ message: "", key: 0 });
  const [assertive, setAssertive] = useState<AnnouncementState>({ message: "", key: 0 });

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      if (data.ok) setUser(data.user ?? null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadUser();
    window.addEventListener("aashadhara-auth-change", loadUser);
    return () => window.removeEventListener("aashadhara-auth-change", loadUser);
  }, [loadUser]);

  const announce = useCallback(
    (message: string, priority: AnnouncePriority = "polite") => {
      if (priority === "assertive") {
        setAssertive((p) => ({ message, key: p.key + 1 }));
      } else {
        setPolite((p) => ({ message, key: p.key + 1 }));
      }
    },
    []
  );

  return (
    <AnnounceContext.Provider value={{ announce }}>
      <SkipLink />

      <div className="app-shell">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenA11y={() => setA11yPanelOpen(true)}
          language={settings.language}
          role={user?.role ?? null}
        />

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-[90] md:hidden"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div className="app-shell-main-area">
          <Header
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen((o) => !o)}
            onOpenKeyboardHelp={() => setKeyboardHelpOpen(true)}
            language={settings.language}
            user={user}
            onLoggedOut={() => setUser(null)}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 overflow-auto p-6 focus:outline-none"
          >
            <Breadcrumbs />
            {children}
          </main>

          <footer className="px-6 py-4 border-t border-border-soft bg-surface text-xs text-muted flex flex-wrap items-center justify-between gap-2 no-print">
            <span>
              AashaDhara — AI supports teachers, does not diagnose, and teachers review all output.
            </span>
            <Link
              href="/about"
              className="text-accent font-medium underline underline-offset-2 hover:text-accent-hover"
            >
              About &amp; Privacy
            </Link>
          </footer>
        </div>
      </div>

      <Announcer
        politeMessage={polite.message}
        politeKey={polite.key}
        assertiveMessage={assertive.message}
        assertiveKey={assertive.key}
      />

      <AccessibilityPanel
        isOpen={a11yPanelOpen}
        onClose={() => setA11yPanelOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />

      <KeyboardHelpDialog
        isOpen={keyboardHelpOpen}
        onClose={() => setKeyboardHelpOpen(false)}
      />
    </AnnounceContext.Provider>
  );
}
