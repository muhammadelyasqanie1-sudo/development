"use client";

import { AlertCircle, ArrowRight, CheckCircle2, CreditCard, Info, RefreshCw, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/client-api";
import { formatDate, formatMoney, parseAmountToMinor } from "@/lib/format";

export type PaymentView = { id: string; amountMinor: number; currency: string; status: "pending" | "paid" | "failed" | "expired" | "refunded"; createdAt: number; paidAt: number | null };

const PRESETS = [5, 10, 25, 50, 100];

export function WalletPanel({ stripeReady, balanceMinor, payments, paymentParam, canceled }: { stripeReady: boolean; balanceMinor: number; payments: PaymentView[]; paymentParam: string; canceled: boolean }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [amount, setAmount] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [returnState, setReturnState] = useState<{ status: "checking" | "paid" | "pending" | "error"; message: string } | null>(null);
  const keyRef = useRef<{ amountMinor: number; key: string } | null>(null);
  const checkedReturn = useRef<string | null>(null);

  const checkPayment = useCallback(async (paymentId: string, fromReturn = false) => {
    setCheckingId(paymentId);
    const result = await apiRequest<{ payment?: PaymentView }>(`/api/payments/${encodeURIComponent(paymentId)}/reconcile`, { method: "POST", csrfToken });
    setCheckingId(null);
    if (!result.ok) { if (fromReturn) setReturnState({ status: "error", message: result.message }); else toast(result.message, "error"); return; }
    const payment = result.data.payment;
    if (payment?.status === "paid") { if (fromReturn) setReturnState({ status: "paid", message: `${formatMoney(payment.amountMinor, payment.currency)} was added to your wallet.` }); toast("Payment confirmed. Your wallet was credited.", "success"); router.refresh(); return; }
    if (fromReturn) { setReturnState({ status: "pending", message: "Stripe has not confirmed this payment yet. If you completed checkout, wait a moment and press Check status again." }); } else { toast("Stripe has not confirmed this payment yet. Try again in a moment.", "info"); }
  }, [csrfToken, router, toast]);

  useEffect(() => {
    if (!paymentParam || checkedReturn.current === paymentParam) return;
    checkedReturn.current = paymentParam;
    setReturnState({ status: "checking", message: "Checking your payment with Stripe…" });
    void checkPayment(paymentParam, true);
  }, [paymentParam, checkPayment]);

  async function startDeposit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const amountMinor = parseAmountToMinor(amount);
    if (amountMinor === null || amountMinor < 500) { setError("Enter an amount of at least $5.00. Use up to two decimal places."); return; }
    if (amountMinor > 100000) { setError("The maximum single deposit is $1,000.00."); return; }
    if (keyRef.current?.amountMinor !== amountMinor) { keyRef.current = { amountMinor, key: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}` }; }
    setBusy(true);
    const result = await apiRequest<{ payment?: { id: string; checkoutUrl?: string | null; status: string }; replayed?: boolean }>("/api/wallet/deposit", { method: "POST", body: { amountMinor, idempotencyKey: keyRef.current.key }, csrfToken });
    if (!result.ok) { setBusy(false); setError(result.message); if (result.code === "PAYMENTS_NOT_CONFIGURED") { keyRef.current = null; router.refresh(); } return; }
    const url = result.data.payment?.checkoutUrl;
    if (!url) { setBusy(false); toast("No checkout link was created. Check the payment list below for its status.", "info"); router.refresh(); return; }
    window.location.assign(url);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr] xl:items-start">
      <div className="space-y-6">
        <section className="card-premium relative overflow-hidden p-6"><div className="pointer-events-none absolute -end-10 -top-16 size-56 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" /><div className="relative"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Available balance</p><span className="grid size-10 place-items-center rounded-[12px] border border-accent/25 bg-accent/10 text-[#c9c4ff]"><Wallet className="size-[18px]" aria-hidden="true" /></span></div><p className="mt-3 text-[2.4rem] font-semibold leading-none tracking-tight text-ink">{formatMoney(balanceMinor)}</p><p className="mt-3 text-xs leading-relaxed text-muted">USD wallet. Prices are debited from this balance when you confirm an order. Withdrawals are not supported.</p></div></section>
        {canceled ? <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-white/[0.03] p-4 text-sm text-muted" role="status"><Info className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" /><p>Checkout was cancelled. Your wallet balance was not changed.</p></div> : null}
        {returnState ? <div className={`flex items-start gap-2.5 rounded-[14px] border p-4 text-sm leading-relaxed ${returnState.status === "paid" ? "border-success/25 bg-success/[0.08] text-[#a5ecd3]" : returnState.status === "error" ? "border-danger/25 bg-danger/[0.08] text-[#ffb2be]" : "border-accent/25 bg-accent/[0.08] text-[#c9d2ff]"}`} role="status">{returnState.status === "checking" ? <Spinner className="mt-0.5 shrink-0" /> : returnState.status === "paid" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}<div className="min-w-0 flex-1"><p>{returnState.message}</p>{returnState.status !== "checking" ? <a href="/dashboard/wallet" className="mt-1.5 inline-block text-xs font-medium underline underline-offset-2">Dismiss this message</a> : null}</div></div> : null}
        <section className="card p-5 sm:p-6"><h2 className="flex items-center gap-2 text-base font-semibold text-ink"><CreditCard className="size-4 text-accent-2" aria-hidden="true" /> Add funds with Stripe Checkout</h2>{!stripeReady ? <div className="mt-4 rounded-[14px] border border-warning/25 bg-warning/[0.08] p-4 text-sm leading-relaxed text-[#ffe1a8]"><p className="flex items-center gap-2 font-semibold"><AlertCircle className="size-4" aria-hidden="true" /> Card deposits are not available yet</p><p className="mt-1.5 text-xs leading-relaxed text-[#e3cda6]">Stripe keys and a webhook secret are not configured on this deployment. Ask an administrator to set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.</p></div> : (<form onSubmit={startDeposit} className="mt-4" noValidate><p className="text-sm leading-relaxed text-muted">Choose an amount in US dollars. You will be redirected to Stripe Checkout. Your wallet is credited only after Stripe confirms the payment on our server.</p><div className="mt-4 flex flex-wrap gap-2">{PRESETS.map((value) => (<button key={value} type="button" onClick={() => setAmount(String(value))} className={`rounded-[10px] border px-3.5 py-2 text-sm font-medium transition ${amount === String(value) ? "border-accent/50 bg-accent/15 text-ink" : "border-line bg-white/[0.02] text-muted hover:text-ink"}`} aria-pressed={amount === String(value)}>${value}</button>))}</div><label htmlFor="deposit-amount" className="label mt-4">Amount (USD)</label><div className="flex items-center gap-2"><span className="grid h-11 w-10 place-items-center rounded-s-[12px] border border-e-0 border-line-strong bg-white/[0.03] text-sm text-muted">$</span><input id="deposit-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, "").slice(0, 8))} className="input rounded-s-none" placeholder="10.00" autoComplete="off" /></div><p className="mt-2 text-xs text-muted">Minimum $5.00, maximum $1,000.00 per deposit.</p>{error ? <p className="mt-2 text-xs leading-relaxed text-[#ff9baa]" role="alert">{error}</p> : null}<button type="submit" disabled={busy} className="btn btn-primary btn-lg mt-4 w-full">{busy ? <Spinner /> : <CreditCard className="size-4" aria-hidden="true" />} {busy ? "Creating secure checkout…" : "Continue to Stripe Checkout"}</button><p className="mt-3 text-[0.7rem] leading-relaxed text-muted">Vantel never receives or stores full card details. Your bank may apply its own fees or exchange-rate margin. Deposits are non-withdrawable and can only be spent on orders; unused balance can be refunded to your wallet by support only where the Refund Policy allows.</p></form>)}</section>
      </div>
      <div className="space-y-6">
        <section className="card overflow-hidden"><div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4"><h2 className="text-base font-semibold text-ink">Deposit history</h2><span className="badge badge-neutral">{payments.length} record{payments.length === 1 ? "" : "s"}</span></div>{payments.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No card deposits have been started yet.</p> : <ul className="divide-y divide-line">{payments.map((payment) => (<li key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="text-sm font-semibold text-ink">{formatMoney(payment.amountMinor, payment.currency)}</p><p className="mt-0.5 text-xs text-muted">{formatDate(payment.createdAt, true)}{payment.paidAt ? ` · Paid ${formatDate(payment.paidAt, true)}` : ""}</p><p className="mt-0.5 font-mono text-[0.65rem] text-muted">{payment.id}</p></div><div className="flex items-center gap-2"><StatusBadge status={payment.status} />{payment.status === "pending" ? <button type="button" onClick={() => void checkPayment(payment.id)} disabled={checkingId !== null} className="btn btn-secondary btn-sm">{checkingId === payment.id ? <Spinner /> : <RefreshCw className="size-3.5" aria-hidden="true" />} Check status</button> : null}</div></li>))}</ul>}</section>
        <section className="card p-5"><h2 className="text-sm font-semibold text-ink">How deposits are credited</h2><ol className="mt-3 space-y-3 text-sm text-muted"><li className="flex gap-2.5"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[0.68rem] font-semibold text-[#c9c4ff]">1</span> Stripe Checkout confirms the card payment.</li><li className="flex gap-2.5"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[0.68rem] font-semibold text-[#c9c4ff]">2</span> Stripe calls our signed webhook. The signature is verified before anything changes.</li><li className="flex gap-2.5"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[0.68rem] font-semibold text-[#c9c4ff]">3</span> The wallet is credited once, with a unique ledger reference. Duplicate events are ignored.</li><li className="flex gap-2.5"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[0.68rem] font-semibold text-[#c9c4ff]">4</span> If the webhook is delayed, the payment stays Pending. Press Check status to ask Stripe directly.</li></ol><a href="/dashboard/transactions" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">View full wallet ledger <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" /></a></section>
      </div>
    </div>
  );
}
