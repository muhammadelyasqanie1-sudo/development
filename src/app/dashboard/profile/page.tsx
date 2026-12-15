import type { Metadata } from "next";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { requirePageUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await requirePageUser("/dashboard/profile");

  return (
    <>
      <DashboardHeader title="Profile" description="Your name, sign-in email, and account details." />
      <ProfileForm
        initialName={session.name}
        email={session.email}
        emailVerified={Boolean(session.emailVerifiedAt)}
        referralCode={session.referralCode}
        createdAt={session.createdAt}
        role={session.role}
      />
    </>
  );
}
