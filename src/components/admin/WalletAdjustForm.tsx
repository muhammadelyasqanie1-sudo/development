"use client";

import { Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { formatMoney, parseAmountToMinor } from "@/lib/format";

export function WalletAdjustForm({ userId, balanceMinor }: { userId: string; balanceMinor: number }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const negative = amount.trim().startsWith("-");
  const unsigned = amount.trim().replace(/^[+-]/, "");
  const parsed = parseAmountToMinor(unsigned);
  const signedMinor = parsed !== null ? (negative ? -parsed : parsed) : null;
  const valid = signedMinor !== null && signedMinor !== 0 && Math.abs(signedMinor) <= 1_000_000 && reason.trim().length >= 5;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (parsed === null || parsed === 0) {
      setError("Enter an amount such as 10.00 to credit or -5.00 to debit. Use up to two decimal places.");
      return;
    }
    if (parsed > 1_000_000) {
      setError("The maximum adjustment is $10,000.00.");
      return;
    }
    if (reason.trim().length < 5) {
      setError("Give a clear reason of at least 5 characters. It is stored in the ledger and audit log.");
      return;
    }
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; balanceAfterMinor?: number }>("/api/admin/wallet/adjust", {
      method: "POST",
      body: { userId, amountMinor: negative ? -parsed : parsed, reason: reason.trim() },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      setConfirm(false);
      return;
    }
    toast(`Wallet adjusted. New balance: ${formatMoney(result.data.balanceAfterMinor ?? 0)}.`, "success");
    setConfirm(false);
    setAmount("");
    setReason("");
    router.refresh();
  }

  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><Wallet className="size-4 text-accent-2" aria-hidden="true" /> Adjust wallet balance</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">
        Use for audited corrections only. A positive number credits the wallet; a negative number debits it and fails if the balance is too low. Current balance: <span className="font-semibold text-[#d7dcf2]">{formatMoney(balanceMinor)}</span>.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        {error ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-xs leading-relaxed text-[#ffb2be]" role="alert">{error}</p> : null}
        <div>
          <label htmlFor="adjust-amount" className="label">Amount (USD)</label>
          <input id="adjust-amount" value={amount} onChange={(event) => { setAmount(event.target.value.replace(/[^\d.+-]/g, "").slice(0, 10)); setConfirm(false); }} className="input" placeholder="10.00 or -5.00" inputMode="decimal" autoComplete="off" />
          <p className="mt-1.5 text-xs text-muted">
            {signedMinor !== null && signedMinor !== 0
              ? `${signedMinor > 0 ? "Credit" : "Debit"} ${formatMoney(Math.abs(signedMinor))} · balance after ${formatMoney(Math.max(0, balanceMinor + signedMinor))}`
              : "Positive = credit, negative = debit."}
          </p>
        </div>
        <div>
          <label htmlFor="adjust-reason" className="label">Reason <span className="font-normal text-muted">(required, audit log)</span></label>
          <textarea id="adjust-reason" value={reason} onChange={(event) => { setReason(event.target.value); setConfirm(false); }} rows={2} maxLength={500} className="textarea" placeholder="e.g. Goodwill credit for order VN-… after provider outage" />
        </div>
        {confirm ? (
          <div className="rounded-[12px] border border-warning/25 bg-warning/[0.07] p-3.5">
            <p className="text-xs leading-relaxed text-[#ffe1a8]">
              Confirm {negative ? "debit" : "credit"} of {formatMoney(parsed || 0)}. This writes a ledger entry and an audit log record immediately. It cannot be undone from this page.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="submit" disabled={busy || !valid} className="btn btn-primary btn-sm">{busy ? <Spinner /> : null} Yes, apply adjustment</button>
              <button type="button" onClick={() => setConfirm(false)} disabled={busy} className="btn btn-ghost btn-sm">Cancel</button>
            </div>
          </div>
        ) : (
          <button type="submit" disabled={!valid || busy} className="btn btn-secondary w-full">Review adjustment</button>
        )}
      </form>
    </section>
  );
}
