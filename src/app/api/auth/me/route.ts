/**
 * src/app/api/auth/me/route.ts
 *
 * GET /api/auth/me — returns the current signed-in user or null.
 */

import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getServerSession();
  return NextResponse.json({ ok: true, user });
}
