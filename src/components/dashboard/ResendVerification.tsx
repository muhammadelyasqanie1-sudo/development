"use client";

import { MailCheck } from "lucide-react";
import { useState } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";

export function ResendVerification({ compact = false }: { compact?: boolean }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function resend() {
    setLoading(true);
    const result = await apiRequest<{ ok?: boolean; message?: string }>("/api/auth/resend-verification", {
      method: "POST",
      csrfToken,
    });
    setLoading(false);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    toast(result.data.message || "Verification request sent.", "info");
  }

  return (
    <button type="button" onClick={() => void resend()} disabled={loading} className={compact ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm"}>
      {loading ? <Spinner /> : <MailCheck className="size-3.5" aria-hidden="true" />}
      {loading ? "Sending…" : "Resend verification email"}
    </button>
  );
}
