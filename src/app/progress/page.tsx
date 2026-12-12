/**
 * src/app/progress/page.tsx
 *
 * Class and per-student progress overview, accessible charts,
 * demo data seeder, CSV export, and print-friendly report.
 */

import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import ProgressDashboard from "@/components/progress/ProgressDashboard";

export const metadata: Metadata = {
  title: "Progress",
};

export default function ProgressPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Class Progress
        </Heading>
        <p className="text-muted mt-1">
          Encouraging insights into what helps each student understand best.
        </p>
      </div>

      <ProgressDashboard />
    </div>
  );
}
