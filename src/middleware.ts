/**
 * src/middleware.ts
 *
 * Role-based route protection using signed httpOnly cookie (`aashadhara_session`).
 */

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const PUBLIC_PATHS = ["/", "/login", "/about"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always allow Next internals, static assets, auth endpoints, and /api/setup
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname === "/api/setup" ||
    pathname === "/pdf.worker.min.mjs" ||
    pathname === "/favicon.ico" ||
    PUBLIC_PATHS.includes(pathname)
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { ok: false, error: "Please sign in first." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Admin-only routes
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (session.role !== "admin") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { ok: false, error: "Admin access required." },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Teacher or Admin only routes (students cannot open these)
  const teacherOrAdminPrefixes = [
    "/students",
    "/lessons/new",
    "/progress",
    "/api/students",
  ];
  const isTeacherOnly =
    teacherOrAdminPrefixes.some((p) => pathname.startsWith(p)) ||
    /^\/lessons\/\d+\/debug/.test(pathname);

  if (isTeacherOnly && session.role === "student") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { ok: false, error: "Teachers or admins only." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
