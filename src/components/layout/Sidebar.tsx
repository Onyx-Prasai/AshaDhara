/**
 * src/components/layout/Sidebar.tsx
 *
 * Left navigation sidebar with English / Nepali label support.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import clsx from "clsx";
import { t, type UiLanguage, type LabelKey } from "@/lib/i18n";
import type { UserRole } from "@/lib/auth";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenA11y: () => void;
  language: UiLanguage;
  role?: UserRole | null;
}

const NAV_ITEMS: {
  href: string;
  labelKey: LabelKey;
  icon: ReactNode;
}[] = [
  {
    href: "/dashboard",
    labelKey: "nav_dashboard",
    icon: (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    href: "/lessons",
    labelKey: "nav_lessons",
    icon: (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
      </svg>
    ),
  },
  {
    href: "/students",
    labelKey: "nav_students",
    icon: (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87" />
        <path d="M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    href: "/progress",
    labelKey: "nav_progress",
    icon: (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6"  y1="20" x2="6"  y2="14" />
      </svg>
    ),
  },
  {
    href: "/settings",
    labelKey: "nav_settings",
    icon: (
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
      </svg>
    ),
  },
];

export default function Sidebar({
  isOpen,
  onClose,
  onOpenA11y,
  language,
  role = "teacher",
}: SidebarProps) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (role === "student") {
      return item.href === "/dashboard";
    }
    return true;
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) closeButtonRef.current?.focus();
  }, [isOpen]);

  return (
    <aside
      id="sidebar-nav"
      className="app-shell-sidebar"
      data-mobile-open={isOpen}
      role={isOpen ? "dialog" : undefined}
      aria-modal={isOpen ? true : undefined}
      aria-label={isOpen ? "Navigation menu" : undefined}
    >
      <div className="flex items-center justify-between px-5 py-5 border-b border-border-soft">
        <span className="flex items-center gap-2 font-bold text-lg text-foreground">
          <span aria-hidden="true" className="text-2xl">🌊</span>
          AashaDhara
        </span>

        <button
          ref={closeButtonRef}
          onClick={onClose}
          className="md:hidden p-2 rounded-lg text-muted hover:bg-border-soft min-h-touch min-w-touch flex items-center justify-center"
          aria-label="Close navigation menu"
        >
          ✕
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 px-3 py-4">
        <ul role="list" className="flex flex-col gap-1">
          {visibleNavItems.map(({ href, labelKey, icon }) => {
            const isActive = pathname.startsWith(href);
            const label =
              role === "student" && href === "/dashboard"
                ? "My lessons"
                : t(language, labelKey);

            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onClose()}
                  className={clsx(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium",
                    "min-h-touch transition-colors",
                    isActive
                      ? "bg-accent-soft text-accent font-semibold"
                      : "text-foreground hover:bg-border-soft"
                  )}
                >
                  {icon}
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/snap"
              aria-current={pathname.startsWith("/snap") ? "page" : undefined}
              onClick={() => onClose()}
              className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium",
                "min-h-touch transition-colors",
                pathname.startsWith("/snap")
                  ? "bg-accent-soft text-accent font-semibold"
                  : "text-foreground hover:bg-border-soft"
              )}
            >
              <span aria-hidden="true">📸</span>
              Snap &amp; Learn
            </Link>
          </li>
          {role === "admin" && (
            <li>
              <Link
                href="/admin"
                aria-current={pathname.startsWith("/admin") ? "page" : undefined}
                onClick={() => onClose()}
                className={clsx(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium",
                  "min-h-touch transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-accent-soft text-accent font-semibold"
                    : "text-foreground hover:bg-border-soft"
                )}
              >
                <span aria-hidden="true">🛡️</span>
                Admin
              </Link>
            </li>
          )}
        </ul>
      </nav>

      <div className="px-3 pb-5 border-t border-border-soft pt-4 space-y-1">
        <button
          onClick={onOpenA11y}
          className={clsx(
            "flex items-center gap-3 w-full px-4 py-3 rounded-xl",
            "text-sm font-medium text-foreground hover:bg-border-soft",
            "min-h-touch transition-colors"
          )}
          aria-label="Open accessibility settings"
        >
          <span aria-hidden="true">♿</span>
          {t(language, "btn_accessibility")}
        </button>

        <Link
          href="/about"
          onClick={() => onClose()}
          className={clsx(
            "flex items-center gap-3 w-full px-4 py-3 rounded-xl",
            "text-sm font-medium text-muted hover:bg-border-soft hover:text-foreground",
            "min-h-touch transition-colors"
          )}
        >
          <span aria-hidden="true">ℹ️</span>
          {t(language, "nav_about")}
        </Link>
      </div>
    </aside>
  );
}
