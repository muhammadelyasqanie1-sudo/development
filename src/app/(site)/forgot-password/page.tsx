import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset link for your Vantel account.",
  alternates: { canonical: "/forgot-password" },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell eyebrow="Account recovery" title="Reset your password" subtitle="Enter the email address linked to your account. If it exists, we will send a reset link that works for one hour.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
