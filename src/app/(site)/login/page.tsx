import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import { getSession } from "@/lib/auth";
import { sanitizeNext } from "../auth-helpers";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Vantel account to buy virtual numbers, manage your wallet, and track orders.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const nextPath = sanitizeNext((await searchParams).next);
  const session = await getSession();
  if (session) redirect(nextPath || (session.role === "admin" || session.role === "support" ? "/admin" : "/dashboard"));

  return (
    <AuthShell eyebrow="Welcome back" title="Sign in to your account" subtitle="Access your wallet, orders, active numbers, and support tickets.">
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
