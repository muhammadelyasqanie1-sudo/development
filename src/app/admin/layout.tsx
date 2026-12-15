import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminMetrics } from "@/lib/admin-data";
import { requirePageStaff } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requirePageStaff("/admin");
  const metrics = getAdminMetrics();

  return (
    <AdminShell
      user={{ name: session.name, email: session.email, role: session.role }}
      pendingRefunds={metrics.pendingRefunds}
      openTickets={metrics.openTickets}
      pendingReviews={metrics.pendingReviews}
    >
      {children}
    </AdminShell>
  );
}
