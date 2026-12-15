import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";
import { getSession } from "@/lib/auth";
import { sanitizeNext } from "../auth-helpers";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a free Vantel account to buy virtual numbers from a secure wallet and track every order.",
  alternates: { canonical: "/register" },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; ref?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeNext(params.next);
  const session = await getSession();
  if (session) redirect(nextPath || "/dashboard");
  const rawRef = Array.isArray(params.ref) ? params.ref[0] || "" : params.ref || "";
  const referral = rawRef.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 24).toUpperCase();

  return (
    <AuthShell eyebrow="Get started" title="Create your Vantel account" subtitle="One account for your wallet, orders, active numbers, and support. No subscription and no card required to register.">
      <RegisterForm nextPath={nextPath} initialReferral={referral} />
    </AuthShell>
  );
}
