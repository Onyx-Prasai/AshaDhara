/**
 * src/components/layout/Breadcrumbs.tsx
 *
 * Visible "You are here" breadcrumb navigation for orientation.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  lessons: "Lessons",
  new: "New Lesson",
  students: "Students",
  progress: "Progress",
  settings: "Settings",
  about: "About & Privacy",
  snap: "Snap & Learn",
  admin: "Admin",
  login: "Sign In",
  iep: "IEP Plan",
  debug: "AI Debug",
};

export default function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav aria-label="Breadcrumb" className="text-xs text-muted mb-4 no-print">
        <span className="font-semibold text-foreground">You are here:</span> Home
      </nav>
    );
  }

  let acc = "";
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted mb-4 no-print">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <span className="font-semibold text-foreground mr-1">You are here:</span>
          <Link href="/" className="underline underline-offset-2 hover:text-foreground">
            Home
          </Link>
        </li>
        {segments.map((seg, idx) => {
          acc += `/${seg}`;
          const isLast = idx === segments.length - 1;
          const label = SEGMENT_LABELS[seg] ?? `#${seg}`;
          return (
            <li key={acc} className="flex items-center gap-1.5">
              <span aria-hidden="true">/</span>
              {isLast ? (
                <span aria-current="page" className="font-semibold text-foreground">
                  {label}
                </span>
              ) : (
                <Link href={acc} className="underline underline-offset-2 hover:text-foreground">
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
