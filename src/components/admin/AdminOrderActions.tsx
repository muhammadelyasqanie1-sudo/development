"use client";

import { AlertTriangle, CheckCircle2, MessageSquarePlus, PhoneCall, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";

type RefundInfo = { id: string; status: string } | null;

export function AdminOrderActions({
  orderId,
  status,
  providerId,
  refund,
}: {
  orderId: string;
  status: string;
  providerId: string;
  refund: RefundInfo;
}) {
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
    void run("assign", `/api/admin/orders/${orderId}`, { action: "assign_number", phoneNumber: phoneNumber.trim(), note: assignNote.trim() || undefined }, "Number assigned. The order is now active.", () => {
      setPhoneNumber("");
      setAssignNote("");
    });
  }

  function addMessage(event: FormEvent) {
    event.preventDefault();
    void run("message", `/api/admin/orders/${orderId}`, { action: "manual_message", sender: sender.trim(), body: messageBody.trim() }, "Inbound message recorded for the customer.", () => {
      setSender("");
      setMessageBody("");
    });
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
          <label htmlFor="refund-note" className="label mt-3">Decision note <span className="font-normal text-muted">(optional, visible to the customer)</span></label>
          <textarea id="refund-note" value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={500} className="textarea" placeholder="Explain the decision…" />
          {confirm === "approve" || confirm === "reject" ? (
            <div className="mt-3 rounded-[12px] border border-line bg-[#080b14]/60 p-3">
              <p className="text-xs leading-relaxed text-[#d7dcf2]">
                {confirm === "approve" ? "Confirm approval: the order price will be credited to the customer wallet." : "Confirm rejection: the order will return to its previous status."}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void run("refund", `/api/admin/refunds/${refund.id}`, { decision: confirm, note: note.trim() || undefined }, confirm === "approve" ? "Refund approved and wallet credited." : "Refund request rejected.", () => setNote(""))}
                  className={`btn btn-sm ${confirm === "approve" ? "btn-primary" : "btn-danger"}`}
                >
                  {busy === "refund" ? <Spinner /> : confirm === "approve" ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : <XCircle className="size-3.5" aria-hidden="true" />}
                  {confirm === "approve" ? "Yes, approve refund" : "Yes, reject refund"}
                </button>
                <button type="button" onClick={() => setConfirm(null)} disabled={busy !== null} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setConfirm("approve")} className="btn btn-primary btn-sm"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Approve refund</button>
              <button type="button" onClick={() => setConfirm("reject")} className="btn btn-secondary btn-sm"><XCircle className="size-3.5" aria-hidden="true" /> Reject refund</button>
            </div>
          )}
        </div>
      ) : null}

      {canAssign ? (
        <form onSubmit={assignNumber} className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-ink"><PhoneCall className="size-4 text-accent-2" aria-hidden="true" /> Assign a verified number</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Only assign a number that the provider has actually supplied for this order. The customer sees it immediately and the expiry timer starts.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="assign-phone" className="label">Phone number</label>
              <input id="assign-phone" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} className="input" placeholder="+1 202 555 0123" maxLength={24} required />
            </div>
            <div>
              <label htmlFor="assign-note" className="label">Internal note <span className="font-normal text-muted">(optional)</span></label>
              <input id="assign-note" value={assignNote} onChange={(event) => setAssignNote(event.target.value)} className="input" placeholder="Provider reference or note" maxLength={500} />
            </div>
          </div>
          <button type="submit" disabled={busy !== null} className="btn btn-primary btn-sm mt-3">
            {busy === "assign" ? <Spinner /> : <CheckCircle2 className="size-3.5" aria-hidden="true" />} Assign number and activate
          </button>
        </form>
      ) : null}

      {canRecordMessage ? (
        <form onSubmit={addMessage} className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-ink"><MessageSquarePlus className="size-4 text-accent-2" aria-hidden="true" /> Record an inbound message</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Add a message the provider forwarded for this number. The customer sees it on their order page. Never add content the customer did not receive.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[0.4fr_0.6fr]">
            <div>
              <label htmlFor="msg-sender" className="label">Sender</label>
              <input id="msg-sender" value={sender} onChange={(event) => setSender(event.target.value)} className="input" placeholder="e.g. WhatsApp" maxLength={80} required />
            </div>
            <div>
              <label htmlFor="msg-body" className="label">Message body</label>
              <textarea id="msg-body" value={messageBody} onChange={(event) => setMessageBody(event.target.value)} rows={2} className="textarea" placeholder="Paste the message exactly as received…" maxLength={2000} required />
            </div>
          </div>
          <button type="submit" disabled={busy !== null} className="btn btn-primary btn-sm mt-3">
            {busy === "message" ? <Spinner /> : <MessageSquarePlus className="size-3.5" aria-hidden="true" />} Add message for customer
          </button>
        </form>
      ) : null}

      {canComplete || canFail ? (
        <div className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
          <p className="text-sm font-medium text-ink">Close this order</p>
          {confirm === "complete" || confirm === "fail" ? (
            <div className="mt-3">
              <label htmlFor="close-note" className="label">Note <span className="font-normal text-muted">(optional)</span></label>
              <input id="close-note" value={note} onChange={(event) => setNote(event.target.value)} className="input" maxLength={500} placeholder="Reason or reference" />
              <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[#ffe1a8]">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {confirm === "complete" ? "Completing ends the rental now. The provider number is released if it is still active." : "Failing the order returns the full price to the customer wallet and releases reserved stock."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void run("close", `/api/admin/orders/${orderId}`, { action: confirm, note: note.trim() || undefined }, confirm === "complete" ? "Order marked as completed." : "Order failed and the customer was refunded.", () => setNote(""))}
                  className={`btn btn-sm ${confirm === "complete" ? "btn-primary" : "btn-danger"}`}
                >
                  {busy === "close" ? <Spinner /> : null}
                  {confirm === "complete" ? "Yes, mark completed" : "Yes, fail and refund"}
                </button>
                <button type="button" onClick={() => setConfirm(null)} disabled={busy !== null} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {canComplete ? (
                <button type="button" onClick={() => { setNote(""); setConfirm("complete"); }} className="btn btn-secondary btn-sm"><CheckCircle2 className="size-3.5 text-success" aria-hidden="true" /> Mark completed</button>
              ) : null}
              {canFail ? (
                <button type="button" onClick={() => { setNote(""); setConfirm("fail"); }} className="btn btn-secondary btn-sm"><XCircle className="size-3.5 text-danger" aria-hidden="true" /> Fail and refund</button>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {!canAssign && !canRecordMessage && !canComplete && !canFail && !canDecideRefund ? (
        <p className="mt-3 rounded-[12px] border border-dashed border-line p-3.5 text-xs leading-relaxed text-muted">
          No admin actions are available for this order in its current state. Use Refresh status to check the provider or expiry sweep.
        </p>
      ) : null}
    </section>
  );
}
