/**
 * src/app/students/[id]/iep/page.tsx
 *
 * Route for viewing, generating, editing, and printing a student's IEP draft.
 */

import type { Metadata } from "next";
import IepWorkspace from "@/components/students/IepWorkspace";

export const metadata: Metadata = {
  title: "Student IEP",
};

export default async function StudentIepPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const { id } = await Promise.resolve(params);
  const studentId = Number(id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div role="alert" className="p-4 rounded-2xl bg-danger-soft text-danger border border-danger">
          That student link does not look valid.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <IepWorkspace studentId={studentId} />
    </div>
  );
}
