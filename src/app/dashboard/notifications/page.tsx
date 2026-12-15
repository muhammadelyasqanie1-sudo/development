import type { Metadata } from "next";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { listUserNotifications } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await requirePageUser("/dashboard/notifications");
  const notifications = listUserNotifications(session.id, 50);

  return (
    <>
      <DashboardHeader
        title="Notifications"
        description="Account and order updates. Notifications stay here until you mark them as read."
      />
      <NotificationsPanel initial={notifications} />
    </>
  );
}
