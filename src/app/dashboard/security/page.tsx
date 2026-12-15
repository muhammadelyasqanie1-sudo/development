import type { Metadata } from "next";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { SecurityPanel } from "@/components/dashboard/SecurityPanel";
import { listActiveSessions } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const session = await requirePageUser("/dashboard/security");
  const sessions = listActiveSessions(session.id, session.sessionId);

  return (
    <>
      <DashboardHeader title="Security" description="Manage your password, two-factor authentication, and signed-in devices." />
      <SecurityPanel twofaEnabled={session.twofaEnabled} sessions={sessions} />
    </>
  );
}
