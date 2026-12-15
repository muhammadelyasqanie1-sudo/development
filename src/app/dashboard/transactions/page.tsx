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

const TYPE_LABELS: Record<string, string> = {
  deposit: "Card deposit",
  purchase: "Order purchase",
  refund: "Refund",
  referral_reward: "Referral reward",
  adjustment: "Admin adjustment",
};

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
      <DashboardHeader
        title="Transactions"
        description="An append-only list of every wallet movement on your account. Each row has a unique reference and the balance after the change."
        actions={<Link href="/dashboard/wallet" className="btn btn-primary btn-sm">Add funds</Link>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Current balance</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(balance)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total credited</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-success">{formatMoney(summary.credits)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total spent</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(summary.debits)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Ledger entries</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{summary.count}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No wallet transactions yet"
          description="Add funds to your wallet or buy a number, and every credit and debit will be listed here with its reference."
          action={<Link href="/dashboard/wallet" className="btn btn-primary btn-sm">Go to wallet</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                  <th className="px-5 py-3.5 text-start font-semibold">Type</th>
                  <th className="px-5 py-3.5 text-start font-semibold">Description and reference</th>
                  <th className="px-5 py-3.5 text-start font-semibold">Date</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Amount</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Balance after</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const credit = String(row.direction) === "credit";
                  return (
                    <tr key={String(row.id)} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-2 text-sm font-medium ${credit ? "text-[#9cebcf]" : "text-[#ffb2be]"}`}>
                          <span className={`grid size-7 place-items-center rounded-lg ${credit ? "bg-success/12 text-success" : "bg-danger/12 text-danger"}`}>
                            {credit ? <ArrowDownLeft className="size-3.5" aria-hidden="true" /> : <ArrowUpRight className="size-3.5" aria-hidden="true" />}
                          </span>
                          {typeLabel(String(row.type))}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[#d7dcf2]">{String(row.description)}</p>
                        <p className="mt-0.5 break-all font-mono text-[0.68rem] text-muted">{String(row.reference)}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(Number(row.created_at), true)}</td>
                      <td className={`whitespace-nowrap px-5 py-4 text-end font-semibold ${credit ? "text-success" : "text-[#ff9baa]"}`}>
                        {credit ? "+" : "−"}{formatMoney(Number(row.amount_minor), String(row.currency || "USD"))}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-end text-[#c3cbe0]">{formatMoney(Number(row.balance_after_minor), String(row.currency || "USD"))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Showing the latest {rows.length} ledger entr{rows.length === 1 ? "y" : "ies"}. Wallet references are unique: a retried or duplicate request can never apply the same entry twice.
      </p>
    </>
  );
}
