"use client";

import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/client-api";
import { formatDate, formatMoney } from "@/lib/format";
import type { AdminRefundRow } from "@/lib/admin-data";

export function RefundPanel({ refunds }: { refunds: AdminRefundRow[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<{ id: string; decision: "approve" | "reject" } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = refunds.filter((refund) => refund.status === "requested");
  const history = refunds.filter((refund) => refund.status !== "requested");

  async function decide(refund: AdminRefundRow, decision: "approve" | "reject") {
    setError(null);
    setBusy(`${refund.id}:${decision}`);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/refunds/${refund.id}`, {
      method: "POST",
      body: { decision, note: (notes[refund.id] || "").trim() || undefined },
      csrfToken,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    toast(decision === "approve" ? "Refund approved. The amount was credited to the customer wallet." : "Refund request rejected. The order was restored.", "success");
    setConfirm(null);
    router.refresh();
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><RotateCcw className="size-4 text-accent-2" aria-hidden="true" /> Refund requests</h2>
        <span className={`badge ${pending.length > 0 ? "badge-warning" : "badge-neutral"}`}>{pending.length} waiting for a decision</span>
      </div>
      {error ? <p className="mx-5 mt-4 rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{error}</p> : null}

      {pending.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted">No refund requests need a decision right now.</p>
      ) : (
        <ul className="divide-y divide-line">
          {pending.map((refund) => (
            <li key={refund.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    <Link href={`/admin/orders/${refund.order_id}`} className="hover:text-accent-2">{refund.order_code}</Link> · {formatMoney(refund.amount_minor, refund.currency)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{refund.user_name} ({refund.user_email}) · requested {formatDate(refund.created_at, true)}</p>
                </div>
                <StatusBadge status={refund.status} />
              </div>
              <p className="mt-3 rounded-[12px] border border-line bg-white/[0.025] p-3 text-sm leading-relaxed text-[#d7dcf2]">“{refund.reason}”</p>
              <label htmlFor={`refund-note-${refund.id}`} className="label mt-3">Decision note <span className="font-normal text-muted">(optional, shown to the customer)</span></label>
              <textarea
                id={`refund-note-${refund.id}`}
                value={notes[refund.id] || ""}
                onChange={(event) => setNotes((current) => ({ ...current, [refund.id]: event.target.value }))}
                rows={2}
                maxLength={500}
                className="textarea"
                placeholder="Explain the decision…"
              />
              {confirm && confirm.id === refund.id ? (
                <div className="mt-3 rounded-[12px] border border-warning/25 bg-warning/[0.06] p-3.5">
                  <p className="text-xs leading-relaxed text-[#ffe1a8]">
                    {confirm.decision === "approve"
                      ? `Confirm approval: ${formatMoney(refund.amount_minor, refund.currency)} will be credited to the customer wallet and the order will close as Refunded.`
                      : "Confirm rejection: the order will return to its previous status and the refund request will be rejected."}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void decide(refund, confirm.decision)}
                      className={`btn btn-sm ${confirm.decision === "approve" ? "btn-primary" : "btn-danger"}`}
                    >
                      {busy ? <Spinner /> : confirm.decision === "approve" ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : <XCircle className="size-3.5" aria-hidden="true" />}
                      {confirm.decision === "approve" ? "Yes, approve refund" : "Yes, reject refund"}
                    </button>
                    <button type="button" onClick={() => setConfirm(null)} disabled={busy !== null} className="btn btn-ghost btn-sm">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setConfirm({ id: refund.id, decision: "approve" })} className="btn btn-primary btn-sm"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Approve refund</button>
                  <button type="button" onClick={() => setConfirm({ id: refund.id, decision: "reject" })} className="btn btn-secondary btn-sm"><XCircle className="size-3.5" aria-hidden="true" /> Reject refund</button>
                  <Link href={`/admin/orders/${refund.order_id}`} className="btn btn-ghost btn-sm">Open order</Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {history.length > 0 ? (
        <>
          <div className="border-y border-line bg-white/[0.02] px-5 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Refund history</h3>
          </div>
          <ul className="divide-y divide-line">
            {history.slice(0, 25).map((refund) => (
              <li key={refund.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    <Link href={`/admin/orders/${refund.order_id}`} className="hover:text-accent-2">{refund.order_code}</Link> · {formatMoney(refund.amount_minor, refund.currency)} · {refund.user_name}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">Reason: {refund.reason}</p>
                  {refund.admin_note ? <p className="mt-0.5 line-clamp-1 text-xs text-muted">Note: {refund.admin_note}</p> : null}
                  <p className="mt-0.5 text-[0.68rem] text-muted">Requested {formatDate(refund.created_at, true)}{refund.processed_at ? ` · Processed ${formatDate(refund.processed_at, true)}` : ""}</p>
                </div>
                <StatusBadge status={refund.status} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
