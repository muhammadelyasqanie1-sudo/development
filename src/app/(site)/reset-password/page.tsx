import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Choose a New Password", description: "Set a new password.", alternates: { canonical: "/reset-password" } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = (Array.isArray(raw) ? raw[0] : raw) || "";
  return <AuthShell eyebrow="Account recovery" title="Choose a new password" subtitle="Pick a strong password."><ResetPasswordForm token={token.slice(0, 200)} /></AuthShell>;
}
