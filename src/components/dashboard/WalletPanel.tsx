"use client";

import { ArrowDownCircle, ArrowUpCircle, Eye, EyeOff, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { formatDate, formatMoney } from "@/lib/format";
import type { WalletSummary } from "@/lib/wallet";

export function WalletPanel({ initialWallet }: { initialWallet: WalletSummary }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [wallet, setWallet] = useState(initialWallet);
  const [topupAmount, setTopupAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferEmail, setTransferEmail] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const topupRef = useRef<HTMLFormElement>(null);

  async function topup(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const amount = Number(topupAmount);
    if (!Number.isFinite(amount) || amount < 1) {
      setError("Enter a top-up amount of at least $1.");
      return;
    }
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; wallet?: WalletSummary }>("/api/wallet/topup", {
      method: "POST",
      body: { amount },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.data.wallet) setWallet(result.data.wallet);
    setTopupAmount("");
    toast("Wallet topped up.", "success");
    router.refresh();
  }

  async function transfer(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const amount = Number(transferAmount);
    if (!Number.isFinite(amount) || amount < 1) {
      setError("Enter a transfer amount of at least $1.");
      return;
    }
    if (!transferEmail.trim()) {
      setError("Enter the recipient email.");
      return;
    }
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; wallet?: WalletSummary }>("/api/wallet/transfer", {
      method: "POST",
      body: { amount, toEmail: transferEmail.trim(), note: transferNote.trim() },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.data.wallet) setWallet(result.data.wallet);
    setTransferAmount("");
    setTransferEmail("");
    setTransferNote("");
    toast("Transfer sent.", "success");
    router.refresh();
  }

  const recent = wallet.recentTransactions.slice(0, 8);
  const masked = "••••••";

  return (
    <>
      <DashboardHeader
        title="Wallet"
        description="Top up, transfer, and review wallet activity."
        breadcrumb={{ href: "/dashboard", label: "Dashboard" }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted">Available balance</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-ink">{showBalance ? formatMoney(wallet.balance) : masked}</p>
            </div>
            <button type="button" onClick={() => setShowBalance((value) => !value)} className="btn btn-ghost btn-sm" aria-label={showBalance ? "Hide balance" : "Show balance"}>
              {showBalance ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <form ref={topupRef} onSubmit={topup} className="space-y-3 rounded-[14px] border border-line bg-white/[0.025] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink"><ArrowDownCircle className="size-4 text-accent-2" aria-hidden="true" /> Top up</p>
              <div>
                <label htmlFor="topup-amount" className="label">Amount (USD)</label>
                <input id="topup-amount" type="number" min="1" step="0.01" value={topupAmount} onChange={(event) => setTopupAmount(event.target.value)} className="input" placeholder="25.00" required />
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary btn-sm">{busy ? "Processing…" : "Top up wallet"}</button>
            </form>
            <form onSubmit={transfer} className="space-y-3 rounded-[14px] border border-line bg-white/[0.025] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink"><ArrowUpCircle className="size-4 text-accent-2" aria-hidden="true" /> Transfer</p>
              <div>
                <label htmlFor="transfer-email" className="label">Recipient email</label>
                <input id="transfer-email" type="email" value={transferEmail} onChange={(event) => setTransferEmail(event.target.value)} className="input" placeholder="friend@example.com" required />
              </div>
              <div>
                <label htmlFor="transfer-amount" className="label">Amount (USD)</label>
                <input id="transfer-amount" type="number" min="1" step="0.01" value={transferAmount} onChange={(event) => setTransferAmount(event.target.value)} className="input" placeholder="10.00" required />
              </div>
              <div>
                <label htmlFor="transfer-note" className="label">Note <span className="font-normal text-muted">(optional)</span></label>
                <input id="transfer-note" value={transferNote} onChange={(event) => setTransferNote(event.target.value)} className="input" placeholder="Thanks!" maxLength={140} />
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary btn-sm">{busy ? "Sending…" : "Send transfer"}</button>
            </form>
          </div>
          {error ? <p className="mt-3 text-xs text-[#ff9baa]" role="alert">{error}</p> : null}
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No wallet activity yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {recent.map((transaction) => (
                <li key={transaction.id} className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-white/[0.025] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#d7dcf2]">{transaction.description}</p>
                    <p className="text-xs text-muted">{formatDate(transaction.createdAt, true)}</p>
                  </div>
                  <span className={`font-mono text-sm font-semibold ${transaction.amount >= 0 ? "text-[#7ee0a6]" : "text-[#ff9baa]"}`}>
                    {transaction.amount >= 0 ? "+" : ""}{formatMoney(transaction.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
