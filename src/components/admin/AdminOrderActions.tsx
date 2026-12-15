"use client";

import { AlertTriangle, CheckCircle2, MessageSquarePlus, PhoneCall, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";

type RefundInfo = { id: string; status: string } | null;

export function AdminOrderActions({ orderId, status, providerId, refund }: { orderId: string; status: string; providerId: string; refund: RefundInfo }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"complete" | "fail" | "approve" | "reject" | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [sender, setSender] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [note, setNote] = useState("");

  async function run(key: string, url: string, body: unknown, successMessage: string, reset?: () => void) {
    setError(null);
    setBusy(key);
    const result = await apiRequest<{ ok: boolean }>(url, { method: "POST", body, csrfToken });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    reset?.();
    setConfirm(null);
    toast(successMessage, "success");
    router.refresh();
  }

  async function refresh() {
    setError(null);
    setBusy("refresh");
    const result = await apiRequest<{ ok: boolean }>(`/api/orders/${orderId}/refresh`, { method: "POST", csrfToken });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    toast("Order status refreshed.", "success");
    router.refresh();
  }

  function assignNumber(event: FormEvent) {
    event.preventDefault();
    void run("assign", `/api/admin/orders/${orderId}`, { action: "assign_number", phoneNumber: phoneNumber.trim(), note: assignNote.trim() || undefined }, "Number assigned. The order is now active.", () => { setPhoneNumber(""); setAssignNote(""); });
  }

  function addMessage(event: FormEvent) {
    event.preventDefault();
    void run("message", `/api/admin/orders/${orderId}`, { action: "manual_message", sender: sender.trim(), body: messageBody.trim() }, "Inbound message recorded for the customer.", () => { setSender(""); setMessageBody(""); });
  }

  const canAssign = status === "waiting_provider" && providerId === "manual";
  const canRecordMessage = providerId === "manual" && status === "active";
  const canComplete = status === "active";
  const canFail = status === "waiting_provider";
  const canDecideRefund = Boolean(refund && refund.status === "requested" && status === "refund_pending");

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Admin actions</h2>
        <button type="button" onClick={() => void refresh()} disabled={busy !== null} className="btn btn-secondary btn-sm">
          {busy === "refresh" ? <Spinner /> : <RefreshCw className="size-3.5" aria-hidden="true" />} Refresh status
        </button>
      </div>
      {error ? <p className="mt-3 rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-xs leading-relaxed text-[#ffb2be]" role="alert">{error}</p> : null}
      {canDecideRefund && refund ? (
        <div className="mt-4 rounded-[14px] border border-warning/25 bg-warning/[0.06] p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-[#ffe1a8]"><RotateCcw className="size-4" aria-hidden="true" /> Refund decision</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Approving credits the full order amount to the customer&apos;s wallet and closes the order as Refunded. Rejecting restores the previous order status.</p>
        </div>
      ) : null}
    </section>
  );
}
