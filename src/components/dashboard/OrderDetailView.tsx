"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  History,
  Info,
  LifeBuoy,
  MessageSquareText,
  Phone,
  RefreshCw,
  RotateCcw,
  Star,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/client-api";
import { durationLabel, formatDate, formatMoney, numberTypeLabel, statusLabel, timeRemaining } from "@/lib/format";
import type { OrderDetail } from "@/lib/orders";

function guidance(order: OrderDetail): { tone: "info" | "warning" | "success" | "danger"; text: string } {
  switch (order.status) {
    case "processing":
      return { tone: "info", text: "We received your payment and are contacting the provider. Press Refresh to check the status." };
    case "waiting_provider":
      return {
        tone: "warning",
        text: order.providerId === "manual"
          ? "Waiting for a verified number to be assigned under manual fulfilment. You can cancel now for a full wallet refund."
          : "Waiting for the provider to assign a number. Press Refresh to check again. You can cancel now for a full wallet refund.",
      };
    case "active":
      return {
        tone: "success",
        text: order.providerId === "manual"
          ? "Your number is active. Manually fulfilled numbers show messages when support records them from the provider; press Refresh to check for updates."
          : "Your number is active. Press Refresh to fetch new inbound messages.",
      };
    case "completed":
      return { tone: "info", text: "This order is complete. You can request a refund or leave a review if you have not already." };
    case "expired":
      return { tone: "warning", text: "The rental period ended and the number was released. Stored message content was removed when the order expired." };
    case "refund_pending":
      return { tone: "warning", text: "A refund request is under review. If it is rejected, the order returns to its previous status." };
    case "refunded":
      return { tone: "success", text: "The refund was approved and the amount was credited to your wallet." };
    case "failed":
      return { tone: "danger", text: "The provider could not supply a number. The full amount was returned to your wallet automatically." };
    case "cancelled":
      return { tone: "info", text: "You cancelled this order before a number was assigned. The full amount was returned to your wallet." };
    default:
      return { tone: "info", text: "This order is being processed." };
  }
}

const TONE_STYLES: Record<string, string> = {
  info: "border-accent/25 bg-accent/[0.08] text-[#c9d2ff]",
  warning: "border-warning/25 bg-warning/[0.08] text-[#ffe1a8]",
  success: "border-success/25 bg-success/[0.08] text-[#a5ecd3]",
  danger: "border-danger/25 bg-danger/[0.08] text-[#ffb2be]",
};

export function OrderDetailView({ initialOrder }: { initialOrder: OrderDetail }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [order, setOrder] = useState(initialOrder);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"cancel" | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<number | null>(null);

  // The countdown starts from the server-provided expiry and ticks once per second on the client.
  useEffect(() => {
    if (!initialOrder.expiresAt || initialOrder.status !== "active") return;
    const tick = () => setNow(Date.now());
    const startTimer = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(startTimer);
      clearInterval(timer);
    };
  }, [initialOrder.expiresAt, initialOrder.status]);

  const info = guidance(order);
  const active = order.status === "active";
  const expired = Boolean(order.expiresAt && now > 0 && order.expiresAt <= now);

  async function refresh() {
    setBusy("refresh");
    const result = await apiRequest<{ order?: OrderDetail }>(`/api/orders/${order.id}/refresh`, { method: "POST", csrfToken });
    setBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    if (result.data.order) setOrder(result.data.order);
    setLastChecked(Date.now());
    toast("Order status refreshed.", "success");
    router.refresh();
  }

  async function cancelOrder() {
    setBusy("cancel");
    const result = await apiRequest<{ order?: OrderDetail }>(`/api/orders/${order.id}/cancel`, { method: "POST", csrfToken });
    setBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    if (result.data.order) setOrder(result.data.order);
    setConfirm(null);
    toast("Order cancelled. The full amount was returned to your wallet.", "success");
    router.refresh();
  }

  async function submitRefund(event: FormEvent) {
    event.preventDefault();
    setRefundError(null);
    if (refundReason.trim().length < 10) {
      setRefundError("Give at least 10 characters of detail so support can review your request.");
      return;
    }
    setBusy("refund");
    const result = await apiRequest<{ order?: OrderDetail }>(`/api/orders/${order.id}/refund`, {
      method: "POST",
      body: { reason: refundReason.trim() },
      csrfToken,
    });
    setBusy(null);
    if (!result.ok) {
      setRefundError(result.message);
      return;
    }
    if (result.data.order) setOrder(result.data.order);
    setRefundReason("");
    toast("Refund request submitted. Support will review it.", "success");
    router.refresh();
  }

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    setReviewError(null);
    if (reviewBody.trim().length < 10) {
      setReviewError("Write at least 10 characters about your experience.");
      return;
    }
    setBusy("review");
    const result = await apiRequest<{ message?: string }>(`/api/orders/${order.id}/review`, {
      method: "POST",
      body: { orderId: order.id, rating, body: reviewBody.trim() },
      csrfToken,
    });
    setBusy(null);
    if (!result.ok) {
      setReviewError(result.message);
      return;
    }
    // Reflect the submitted review locally; the server refresh confirms it.
    setOrder((current) => ({
      ...current,
      canReview: false,
      testimonial: { id: `pending-${Date.now()}`, rating, body: reviewBody.trim(), status: "pending" },
    }));
    setReviewBody("");
    toast(result.data.message || "Your review is waiting for moderation.", "success");
    router.refresh();
  }

  return (
    <>
      <DashboardHeader
        title={`${order.serviceName} · ${order.countryName}`}
        description={`Order ${order.orderCode} · placed ${formatDate(order.createdAt, true)}`}
        breadcrumb={{ href: "/dashboard/orders", label: "My orders" }}
        actions={
          <>
            <StatusBadge status={order.status} />
            <button type="button" onClick={() => void refresh()} disabled={busy !== null} className="btn btn-secondary btn-sm">
              {busy === "refresh" ? <Spinner /> : <RefreshCw className="size-3.5" aria-hidden="true" />}
              {busy === "refresh" ? "Checking…" : "Refresh"}
            </button>
          </>
        }
      />

      <div className={`mb-6 flex items-start gap-3 rounded-[16px] border p-4 text-sm leading-relaxed ${TONE_STYLES[info.tone]}`} role="status">
        {info.tone === "warning" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : info.tone === "danger" ? <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : info.tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
        <div className="min-w-0 flex-1">
          <p>{info.text}</p>
          {order.failureReason ? <p className="mt-1.5 text-xs opacity-80">Provider message: {order.failureReason}</p> : null}
        </div>
        {lastChecked ? <span className="hidden shrink-0 text-xs opacity-70 sm:block">Checked {formatDate(lastChecked, true)}</span> : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="min-w-0 space-y-6">
          {/* Number card */}
          <section className="card-premium relative overflow-hidden p-5 sm:p-6">
            <div className="pointer-events-none absolute -end-12 -top-16 size-52 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid size-11 place-items-center rounded-[13px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
                  <Phone className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Your number</p>
                  <p className="text-base font-semibold text-ink">{order.serviceName} in {order.countryFlag} {order.countryName}</p>
                </div>
              </div>

              {order.phoneNumber ? (
                <div className="mt-5 flex flex-col gap-3 rounded-[16px] border border-line-strong bg-[#080b14]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="break-all font-mono text-xl font-semibold tracking-wide text-ink sm:text-2xl" dir="ltr">{order.phoneNumber}</p>
                  <div className="flex shrink-0 gap-2">
                    <CopyButton value={order.phoneNumber} label="Copy number" />
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-[16px] border border-dashed border-line-strong bg-[#080b14]/50 p-4">
                  <p className="text-sm text-muted">
                    {["failed", "cancelled"].includes(order.status)
                      ? "No number was assigned for this order."
                      : ["refund_pending", "refunded"].includes(order.status)
                        ? order.phoneNumber
                          ? order.phoneNumber
                          : "This order is in the refund process. Contact support if you need the number history."
                        : "No number has been assigned yet. It will appear here as soon as the provider supplies it."}
                  </p>
                </div>
              )}

              <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs uppercase tracking-[0.08em] text-muted"><Clock3 className="size-3.5" aria-hidden="true" /> {active ? "Time remaining" : "Rental duration"}</dt>
                  <dd className="mt-1.5 font-semibold text-ink">
                    {active && order.expiresAt
                      ? now > 0
                        ? expired
                          ? "Expiring now…"
                          : timeRemaining(order.expiresAt, now)
                        : formatDate(order.expiresAt, true)
                      : durationLabel(order.durationMinutes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Type</dt>
                  <dd className="mt-1.5 font-semibold text-ink">{numberTypeLabel(order.numberType)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">{order.expiresAt ? "Expires" : "Activated"}</dt>
                  <dd className="mt-1.5 font-semibold text-ink">{formatDate(order.expiresAt || order.activatedAt, true)}</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Messages */}
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                  <MessageSquareText className="size-4 text-accent-2" aria-hidden="true" /> Inbound messages
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Message content is visible only to you while the order is active or reviewable, then removed at expiry.
                </p>
              </div>
              <span className="badge badge-neutral">{order.messages.length} shown{order.messageCount > order.messages.length ? ` of ${order.messageCount}` : ""}</span>
            </div>

            {order.messages.length === 0 ? (
              <div className="mt-5 rounded-[14px] border border-dashed border-line p-6 text-center">
                <p className="text-sm font-medium text-[#c3cbe0]">No inbound messages yet</p>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">
                  {active
                    ? "When the provider delivers a message to this number, it appears here. Press Refresh to check again."
                    : ["processing", "waiting_provider"].includes(order.status)
                      ? "Messages can only arrive after a number is assigned to this order."
                      : "No message content is stored for this order right now."}
                </p>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {order.messages.map((message) => (
                  <li key={message.id} className="rounded-[14px] border border-line bg-white/[0.025] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">From {message.sender}</p>
                      <p className="text-xs text-muted">{formatDate(message.receivedAt, true)}</p>
                    </div>
                    {message.code ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[12px] border border-accent/25 bg-accent/[0.08] px-3.5 py-3">
                        <span className="text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[#b9b3ff]">Detected code</span>
                        <span className="font-mono text-xl font-semibold tracking-[0.2em] text-ink" dir="ltr">{message.code}</span>
                        <CopyButton value={message.code} label="Copy code" compact />
                      </div>
                    ) : null}
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#dbe1f3]">{message.body}</p>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-accent-2" aria-hidden="true" />
              <p>
                {order.providerId === "manual"
                  ? "This order is fulfilled manually. Support records inbound messages when the provider forwards them. If you expected a message, open a support ticket with the order reference."
                  : "Messages are retrieved from the provider when you press Refresh. Some services do not resend old messages."}
              </p>
            </div>
          </section>

          {/* History */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <History className="size-4 text-accent-2" aria-hidden="true" /> Order timeline
            </h2>
            <ol className="mt-5 space-y-0">
              {order.events.map((event, index) => (
                <li key={event.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {index < order.events.length - 1 ? <span className="absolute start-[7px] top-5 h-[calc(100%-12px)] w-px bg-line" aria-hidden="true" /> : null}
                  <span className="relative mt-1 size-[15px] shrink-0 rounded-full border-2 border-[#0d1220] bg-accent" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">{statusLabel(event.toStatus)}</p>
                      <span className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">{event.actorType}</span>
                      <span className="text-xs text-muted">· {formatDate(event.createdAt, true)}</span>
                    </div>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{event.message}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Order reference</dt><dd className="font-mono text-xs text-ink">{order.orderCode}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Service</dt><dd className="text-end text-[#d7dcf2]">{order.serviceName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Country</dt><dd className="text-end text-[#d7dcf2]">{order.countryFlag} {order.countryName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Type</dt><dd className="text-end text-[#d7dcf2]">{numberTypeLabel(order.numberType)} · {durationLabel(order.durationMinutes)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Fulfilment</dt><dd className="text-end text-[#d7dcf2]">{order.providerName}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd><StatusBadge status={order.status} /></dd></div>
              {order.activatedAt ? <div className="flex justify-between gap-3"><dt className="text-muted">Activated</dt><dd className="text-end text-[#d7dcf2]">{formatDate(order.activatedAt, true)}</dd></div> : null}
              {order.expiresAt ? <div className="flex justify-between gap-3"><dt className="text-muted">Expires</dt><dd className="text-end text-[#d7dcf2]">{formatDate(order.expiresAt, true)}</dd></div> : null}
              {order.refundedAt ? <div className="flex justify-between gap-3"><dt className="text-muted">Refunded</dt><dd className="text-end text-[#d7dcf2]">{formatDate(order.refundedAt, true)}</dd></div> : null}
            </dl>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-sm text-muted">Paid from wallet</p>
              <p className="text-lg font-semibold text-ink">{formatMoney(order.amountMinor, order.currency)}</p>
            </div>
            <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">No separate Vantel order fee was added.</p>
          </section>

          {/* Actions */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Available actions</h2>

            {order.canCancel ? (
              <div className="mt-4 rounded-[14px] border border-warning/25 bg-warning/[0.06] p-4">
                <p className="text-sm font-medium text-[#ffe1a8]">Cancel this order</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">No number has been assigned yet. Cancelling returns {formatMoney(order.amountMinor, order.currency)} to your wallet.</p>
                {confirm === "cancel" ? (
                  <div className="mt-3 space-y-2">
                    <button type="button" onClick={() => void cancelOrder()} disabled={busy !== null} className="btn btn-danger btn-sm w-full">
                      {busy === "cancel" ? <Spinner /> : <XCircle className="size-3.5" aria-hidden="true" />}
                      {busy === "cancel" ? "Cancelling…" : "Confirm cancellation"}
                    </button>
                    <button type="button" onClick={() => setConfirm(null)} disabled={busy !== null} className="btn btn-ghost btn-sm w-full">Keep order</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirm("cancel")} className="btn btn-secondary btn-sm mt-3 w-full">Cancel order</button>
                )}
              </div>
            ) : null}

            {order.refund ? (
              <div className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink">Refund request</p>
                  <StatusBadge status={order.refund.status} />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">Reason: {order.refund.reason}</p>
                {order.refund.adminNote ? <p className="mt-1.5 text-xs leading-relaxed text-muted">Support note: {order.refund.adminNote}</p> : null}
                <p className="mt-2 text-[0.68rem] text-muted">Submitted {formatDate(order.refund.createdAt, true)}{order.refund.processedAt ? ` · Processed ${formatDate(order.refund.processedAt, true)}` : ""}</p>
              </div>
            ) : order.canRefund ? (
              <form onSubmit={submitRefund} className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-ink"><RotateCcw className="size-4 text-accent-2" aria-hidden="true" /> Request a refund</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">Refunds are reviewed by support and, if approved, return to your Vantel wallet. Explain what went wrong.</p>
                <label htmlFor="refund-reason" className="label mt-3">Reason</label>
                <textarea id="refund-reason" value={refundReason} onChange={(event) => setRefundReason(event.target.value)} rows={3} maxLength={1000} className="textarea" placeholder="Describe the issue in at least 10 characters…" required />
                {refundError ? <p className="mt-1.5 text-xs text-[#ff9baa]" role="alert">{refundError}</p> : null}
                <button type="submit" disabled={busy !== null} className="btn btn-secondary btn-sm mt-3 w-full">
                  {busy === "refund" ? <Spinner /> : null}
                  {busy === "refund" ? "Submitting…" : "Submit refund request"}
                </button>
              </form>
            ) : null}

            {order.testimonial ? (
              <div className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink">Your review</p>
                  <StatusBadge status={order.testimonial.status} />
                </div>
                <div className="mt-2 flex items-center gap-0.5" aria-label={`${order.testimonial.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className={`size-3.5 ${index < order.testimonial!.rating ? "fill-warning text-warning" : "text-white/15"}`} aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{order.testimonial.body}</p>
                {order.testimonial.status === "pending" ? <p className="mt-2 text-[0.68rem] text-muted">Reviews appear on the homepage only after an administrator approves them.</p> : null}
              </div>
            ) : order.canReview ? (
              <form onSubmit={submitReview} className="mt-4 rounded-[14px] border border-line bg-white/[0.025] p-4">
                <p className="text-sm font-medium text-ink">Leave a verified review</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">Only customers with a completed order can submit one review. It appears publicly after moderation.</p>
                <div className="mt-3 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value} className="rounded-md p-1">
                      <Star className={`size-5 ${value <= rating ? "fill-warning text-warning" : "text-white/20"}`} aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <label htmlFor="review-body" className="sr-only">Review</label>
                <textarea id="review-body" value={reviewBody} onChange={(event) => setReviewBody(event.target.value)} rows={3} maxLength={1000} className="textarea mt-2" placeholder="What was your experience with this order?" required />
                {reviewError ? <p className="mt-1.5 text-xs text-[#ff9baa]" role="alert">{reviewError}</p> : null}
                <button type="submit" disabled={busy !== null} className="btn btn-secondary btn-sm mt-3 w-full">
                  {busy === "review" ? <Spinner /> : <Star className="size-3.5" aria-hidden="true" />}
                  {busy === "review" ? "Submitting…" : "Submit review"}
                </button>
              </form>
            ) : null}

            {!order.canCancel && !order.canRefund && !order.refund && !order.canReview && !order.testimonial ? (
              <p className="mt-3 rounded-[12px] border border-dashed border-line p-3.5 text-xs leading-relaxed text-muted">
                There are no actions available for this order right now. Press Refresh to check for status changes.
              </p>
            ) : null}
          </section>

          <div className="flex items-start gap-3 rounded-[16px] border border-line bg-white/[0.02] p-4">
            <LifeBuoy className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted">
              Need help with this order?{" "}
              <Link href="/dashboard/support?new=1" className="font-medium text-accent-2 hover:underline">Open a support ticket</Link>{" "}
              and include reference <span className="font-mono text-[#c3cbe0]">{order.orderCode}</span>. Never send your password or full card details.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
