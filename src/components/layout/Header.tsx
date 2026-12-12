/**
 * src/components/layout/Header.tsx
 *
 * Top bar showing:
 *   - Hamburger button (mobile)
 *   - Keyboard help button
 *   - Signed-in user name + role (as text)
 *   - Logout button (when signed in)
 */
"use client";

import { useRouter } from "next/navigation";
import clsx from "clsx";
import { t, type UiLanguage } from "@/lib/i18n";
import type { SessionUser } from "@/lib/auth";

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenKeyboardHelp: () => void;
  language: UiLanguage;
  user: SessionUser | null;
  onLoggedOut: () => void;
}

const ROLE_ICON: Record<string, string> = {
  student: "🎒",
  teacher: "👩‍🏫",
  admin: "🛡️",
};

export default function Header({
  sidebarOpen,
  onToggleSidebar,
  onOpenKeyboardHelp,
  language,
  user,
  onLoggedOut,
}: HeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onLoggedOut();
    window.dispatchEvent(new Event("aashadhara-auth-change"));
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className={clsx(
        "app-shell-header",
        "flex flex-wrap items-center gap-3 px-6 py-4",
        "bg-surface border-b border-border-soft",
        "sticky top-0 z-50"
      )}
    >
      <button
        className={clsx(
          "md:hidden p-2 rounded-lg text-muted hover:bg-border-soft",
          "min-h-touch min-w-touch flex items-center justify-center",
          "transition-colors"
        )}
        onClick={onToggleSidebar}
        aria-expanded={sidebarOpen}
        aria-controls="sidebar-nav"
        aria-label={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
      >
        {sidebarOpen ? "✕" : "☰"}
      </button>

      <span className="md:hidden font-bold text-foreground text-lg">
        🌊 AashaDhara
      </span>

      <div className="flex-1" />

      <button
        type="button"
        onClick={onOpenKeyboardHelp}
        className={clsx(
          "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full",
          "text-sm font-medium text-foreground border border-border",
          "hover:bg-border-soft min-h-touch transition-colors"
        )}
      >
        <span aria-hidden="true">⌨️</span>
        <span>{t(language, "btn_keyboard_help")}</span>
      </button>

      {user ? (
        <>
          <div
            className={clsx(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-full",
              "bg-accent-soft text-accent text-sm font-semibold",
              "border border-border-soft"
            )}
          >
            <span aria-hidden="true">{ROLE_ICON[user.role] ?? "👤"}</span>
            <span>
              {user.name} ({user.role.charAt(0).toUpperCase() + user.role.slice(1)})
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className={clsx(
              "inline-flex items-center px-3.5 py-2 rounded-full",
              "text-sm font-semibold text-foreground border border-border",
              "hover:bg-border-soft min-h-touch transition-colors"
            )}
          >
            Log out
          </button>
        </>
      ) : (
        <a
          href="/login"
          className={clsx(
            "inline-flex items-center px-4 py-2 rounded-full",
            "text-sm font-semibold bg-primary text-primary-fg",
            "hover:bg-primary-hover min-h-touch transition-colors"
          )}
        >
          Sign in
        </a>
      )}
    </header>
  );
}
