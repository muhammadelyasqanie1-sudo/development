"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, LockKeyhole, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { formatMoney } from "@/lib/format";

type OfferProp = { id: string; price_minor: number; currency: string; available_count: number; country_name: string; service_name: string };

export function PurchasePanel({ offer, balanceMinor }: { offer: OfferProp; balanceMinor: number | null }) {
  const { user, csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [stage, setStage] = useState<"idle" | "confirm" | "buying">("idle");
  const [error, setError] = useState<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const soldOut = offer.available_count <= 0;
  const afterBalance = balanceMinor === null ? null : balanceMinor - offer.price_minor;
  const enough = balanceMinor !== null && balanceMinor >= offer.price_minor;

  async function confirmPurchase() {
    setError(null);
    if (!csrfToken) { setError("Your security token is missing. Refresh the page and sign in again."); return; }
    if (!idempotencyKey.current) { idempotencyKey.current = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}-idem`; }
    setStage("buying");
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken }, body: JSON.stringify({ offerId: offer.id, idempotencyKey: idempotencyKey.current, expectedPriceMinor: offer.price_minor }) });
      const payload = (await response.json().catch(() => null)) as { order?: { id: string; status: string }; failureMessage?: string | null; error?: { code?: string; message?: string } } | null;
      if (!response.ok || !payload?.order) { const message = payload?.error?.message || "The order could not be created. Try again."; setError(message); toast(message, "error"); setStage("confirm"); if (payload?.error?.code === "PRICE_CHANGED" || payload?.error?.code === "NO_INVENTORY") router.refresh(); return; }
      if (payload.failureMessage) { toast(`Order failed and the full amount was refunded to your wallet. ${payload.failureMessage}`, "error"); } else { toast("Order created. Opening the order page…", "success"); }
      router.push(`/dashboard/orders/${payload.order.id}`);
      router.refresh();
    } catch { setError("Network error. Check your connection and try again."); setStage("confirm"); }
  }

  if (!user) {
    return (<div className="card-premium p-6"><div className="flex items-center justify-between gap-3"><p className="text-sm text-muted">Total price</p><p className="text-2xl font-semibold tracking-tight text-ink">{formatMoney(offer.price_minor, offer.currency)}</p></div><p className="mt-4 text-sm leading-relaxed text-muted">Sign in to buy this number from your wallet. New customers can create an account in a few seconds.</p><div className="mt-5 space-y-2.5"><Link href={`/login?next=${encodeURIComponent(`/offers/${offer.id}`)}`} className="btn btn-primary w-full">Sign in to purchase <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></Link><Link href={`/register?next=${encodeURIComponent(`/offers/${offer.id}`)}`} className="btn btn-secondary w-full">Create an account</Link></div><p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted"><LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />You are not charged until you confirm the purchase.</p></div>);
  }

  return (
    <div className="card-premium p-6">
      <div className="flex items-center justify-between gap-3"><p className="text-sm text-muted">Total price</p><p className="text-2xl font-semibold tracking-tight text-ink">{formatMoney(offer.price_minor, offer.currency)}</p></div>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-[12px] border border-line bg-white/[0.025] px-3.5 py-3 text-sm"><span className="flex items-center gap-2 text-muted"><Wallet className="size-4" aria-hidden="true" /> Wallet balance</span><span className="font-semibold text-ink">{balanceMinor === null ? "—" : formatMoney(balanceMinor)}</span></div>
      {soldOut ? <div className="mt-5 rounded-[14px] border border-danger/25 bg-danger/10 p-4 text-sm leading-relaxed text-[#ffb2be]"><p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" aria-hidden="true" /> Sold out</p><p className="mt-1.5 text-xs text-[#e0aeb6]">This offer has no verified stock. Check the marketplace for other offers.</p></div> : stage === "idle" ? (<><div className="mt-4 space-y-2.5"><button type="button" className="btn btn-primary btn-lg w-full" onClick={() => setStage("confirm")}>Buy now <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></button>{!enough ? <Link href="/dashboard/wallet" className="btn btn-secondary w-full">Add funds to wallet</Link> : null}</div><p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted"><LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />The price is debited from your wallet. If the provider cannot supply the number, the full amount returns automatically.</p></>) : (<div className="mt-4 rounded-[14px] border border-accent/30 bg-accent/[0.07] p-4"><p className="text-sm font-semibold text-ink">Confirm your purchase</p><dl className="mt-3 space-y-2 text-sm"><div className="flex justify-between gap-3"><dt className="text-muted">Offer</dt><dd className="text-end text-[#d7dcf2]">{offer.service_name} · {offer.country_name}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Wallet debit</dt><dd className="font-semibold text-ink">{formatMoney(offer.price_minor, offer.currency)}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted">Balance after purchase</dt><dd className={afterBalance !== null && afterBalance < 0 ? "text-danger" : "text-ink"}>{afterBalance === null ? "—" : formatMoney(Math.max(0, afterBalance))}</dd></div></dl>{error ? <p className="mt-3 text-xs leading-relaxed text-[#ff9baa]" role="alert">{error}</p> : null}<div className="mt-4 space-y-2.5"><button type="button" className="btn btn-primary w-full" onClick={() => void confirmPurchase()} disabled={stage === "buying" || !enough || !csrfToken}>{stage === "buying" ? <Spinner /> : <CheckCircle2 className="size-4" aria-hidden="true" />} {stage === "buying" ? "Creating order…" : `Confirm and pay ${formatMoney(offer.price_minor, offer.currency)}`}</button><button type="button" className="btn btn-ghost w-full" onClick={() => setStage("idle")} disabled={stage === "buying"}>Cancel</button></div><p className="mt-3 text-[0.7rem] leading-relaxed text-muted">By confirming, you accept the Terms of Service, Acceptable Use Policy, and Refund Policy. Acceptance by third-party services is not guaranteed.</p></div>)}
    </div>
  );
}
