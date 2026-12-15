import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getUnreadNotificationCount } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";
import { getWalletBalance } from "@/lib/wallet";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requirePageUser("/dashboard");
  const balanceMinor = getWalletBalance(session.id);
  const unread = getUnreadNotificationCount(session.id);

  return (
    <DashboardShell
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
        emailVerified: Boolean(session.emailVerifiedAt),
      }}
      balanceMinor={balanceMinor}
      unread={unread}
    >
      {children}
    </DashboardShell>
  );
}
