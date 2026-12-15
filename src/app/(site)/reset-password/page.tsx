import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Choose a New Password",
  description: "Set a new password for your Vantel account using a valid reset link.",
  alternates: { canonical: "/reset-password" },
};

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = (Array.isArray(raw) ? raw[0] : raw) || "";

  return (
    <AuthShell eyebrow="Account recovery" title="Choose a new password" subtitle="Pick a strong password you have not used here before. Resetting signs out all active sessions.">
      <ResetPasswordForm token={token.slice(0, 200)} />
      <p className="mt-5 text-center text-xs text-muted">
        Need a new link? <Link href="/forgot-password" className="text-accent-2 hover:underline">Request another reset email</Link>
      </p>
    </AuthShell>
  );
}
