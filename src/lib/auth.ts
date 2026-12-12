/**
 * src/lib/auth.ts
 *
 * Session cookie helpers using `jose` (Edge + Node compatible).
 * Uses httpOnly, SameSite=Lax signed JWT cookie `aashadhara_session`.
 */

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export type UserRole = "student" | "teacher" | "admin";

export interface SessionUser {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  studentId?: number | null;
}

export const SESSION_COOKIE_NAME = "aashadhara_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ??
    "aashadhara-hackathon-demo-secret-change-in-prod-32chars";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = payload.role;
    if (role !== "student" && role !== "teacher" && role !== "admin") {
      return null;
    }
    return {
      userId: Number(payload.userId),
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
      role,
      studentId:
        payload.studentId !== null && payload.studentId !== undefined
          ? Number(payload.studentId)
          : null,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Use inside API route handlers to enforce authentication and role authorization.
 */
export async function requireApiSession(
  allowedRoles?: UserRole[]
): Promise<
  | { session: SessionUser; errorResponse?: undefined }
  | { session?: undefined; errorResponse: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { ok: false, error: "Please sign in first." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      errorResponse: NextResponse.json(
        {
          ok: false,
          error: "You do not have permission to access this resource.",
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
    secure: process.env.NODE_ENV === "production",
  });
}
