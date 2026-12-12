/**
 * src/app/api/lessons/[id]/materials/route.ts
 *
 * PATCH /api/lessons/[id]/materials
 * Saves teacher edits to a generated material in the `materials` table.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import pool from "@/lib/db";
import { requireApiSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const UpdateMaterialSchema = z.object({
  type: z.enum(["easy_read", "listen", "visual", "quiz", "teacher_plan"]),
  content: z.record(z.string(), z.unknown()),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const { errorResponse } = await requireApiSession(["teacher", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await Promise.resolve(context.params);
  const lessonId = Number(id);

  if (!Number.isInteger(lessonId) || lessonId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Invalid lesson ID." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read your edits." },
      { status: 400 }
    );
  }

  const parsed = UpdateMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid material type or content." },
      { status: 400 }
    );
  }

  const { type, content } = parsed.data;

  try {
    await pool.execute(
      `INSERT INTO materials (lesson_id, type, content)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         content = VALUES(content),
         generated_at = CURRENT_TIMESTAMP`,
      [lessonId, type, JSON.stringify(content)]
    );

    return NextResponse.json({ ok: true, type, content });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[PATCH /api/lessons/${id}/materials]`, message);
    return NextResponse.json(
      { ok: false, error: "Could not save your edits right now." },
      { status: 500 }
    );
  }
}
