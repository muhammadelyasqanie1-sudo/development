import type { Metadata } from "next";
import { ArrowDownLeft, ArrowUpRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { getWalletSummary } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";
import { formatDate, formatMoney, statusLabel } from "@/lib/format";
import { getWalletBalance, listWalletTransactions } from "@/lib/wallet";

export const metadata: Metadata = { title: "Transactions" };

const TYPE_LABELS: Record<string, string> = { deposit: "Card deposit", purchase: "Order purchase", refund: "Refund", referral_reward: "Referral reward", adjustment: "Admin adjustment" };

function typeLabel(type: string) {
  return TYPE_LABELS[type] || statusLabel(type);
}

export default async function TransactionsPage() {
  const session = await requirePageUser("/dashboard/transactions");
  const balance = getWalletBalance(session.id);
  const summary = getWalletSummary(session.id);
  const rows = listWalletTransactions(session.id, 200);

  return (
    <>
      <DashboardHeader title="Transactions" description="An append-only list of every wallet movement on your account." actions={<Link href="/dashboard/wallet" className="btn btn-primary btn-sm">Add funds</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Current balance</p><p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(balance)}</p></div>
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total credited</p><p className="mt-2 text-2xl font-semibold tracking-tight text-success">{formatMoney(summary.credits)}</p></div>
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total spent</p><p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(summary.debits)}</p></div>
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Ledger entries</p><p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{summary.count}</p></div>
      </div>
    </>
  );
}
