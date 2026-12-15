import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyEmailView } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Confirm your email address for your Vantel account.",
  alternates: { canonical: "/verify-email" },
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = (Array.isArray(raw) ? raw[0] : raw) || "";

  return (
    <AuthShell eyebrow="Email verification" title="Confirm your email address" subtitle="Verification links are single-use and expire after 24 hours.">
      <VerifyEmailView token={token.slice(0, 200)} />
    </AuthShell>
  );
}
