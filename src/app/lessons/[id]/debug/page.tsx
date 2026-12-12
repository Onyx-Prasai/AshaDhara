/**
 * src/app/lessons/[id]/debug/page.tsx
 *
 * Temporary debug page to trigger all 3 AI generation parts
 * and inspect the raw JSON output.
 */

import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import DebugGenerator from "@/components/lessons/DebugGenerator";

export const metadata: Metadata = {
  title: "Debug AI Generation",
};

export default async function LessonDebugPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id } = await Promise.resolve(params);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Lesson #{id} — AI Debug
        </Heading>
        <p className="text-muted mt-1">
          Test sequential generation of Easy Read, Listen, Visual Steps, Quiz, and Teacher Plan.
        </p>
      </div>

      <DebugGenerator lessonId={id} />
    </div>
  );
}
