/**
 * src/app/admin/page.tsx
 *
 * Admin dashboard route (protected by middleware for role === 'admin').
 */

import type { Metadata } from "next";
import { Heading } from "@/components/ui";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin",
};

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Admin Console
        </Heading>
        <p className="text-muted mt-1">
          Manage Demo Community School accounts, classes, AI safety logs, and data deletion.
        </p>
      </div>

      <AdminDashboard />
    </div>
  );
}
