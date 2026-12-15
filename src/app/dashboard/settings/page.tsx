import type { Metadata } from "next";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { requirePageUser } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await requirePageUser("/dashboard/settings");

  return (
    <>
      <DashboardHeader title="Settings" description="Language, email verification status, and account preferences." />
      <AccountSettings
        email={session.email}
        role={session.role}
        referralCode={session.referralCode}
        emailVerified={Boolean(session.emailVerifiedAt)}
        emailConfigured={isEmailConfigured()}
      />
    </>
  );
}
