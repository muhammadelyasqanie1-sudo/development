import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";
import { getSession } from "@/lib/auth";
import { sanitizeNext } from "../auth-helpers";

export const metadata: Metadata = { title: "Create Account", description: "Create a free Vantel account.", alternates: { canonical: "/register" } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; ref?: string | string[] }> }) {
  const params = await searchParams;
  const nextPath = sanitizeNext(params.next);
  const session = await getSession();
  if (session) redirect(nextPath || "/dashboard");
  return <AuthShell eyebrow="Get started" title="Create your Vantel account" subtitle="One account for your wallet, orders, active numbers, and support."><RegisterForm nextPath={nextPath} initialReferral="" /></AuthShell>;
}
