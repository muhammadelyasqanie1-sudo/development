import type { Metadata } from "next";
import { ArrowDownLeft, ArrowUpRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { listAdminLedger } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate, formatMoney, statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Wallet Ledger" };

const TYPE_LABELS: Record<string, string> = {
  deposit: "Card deposit",
  purchase: "Order purchase",
  refund: "Refund",
  referral_reward: "Referral reward",
  adjustment: "Admin adjustment",
};

const PAGE_SIZE = 30;

export default async function AdminLedgerPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requirePageAdmin("/admin/ledger");
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const { rows, total } = listAdminLedger({ q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(nextPage: number) {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const query = qs.toString();
    return `/admin/ledger${query ? `?${query}` : ""}`;
  }

  return (
    <>
      <DashboardHeader
        title="Wallet ledger"
        description="Every wallet movement across all customers. Entries are append-only, each with a unique reference and the balance after the change."
      />

      <form action="/admin/ledger" method="get" className="mb-5 flex flex-col gap-2 sm:flex-row" role="search">
        <label htmlFor="ledger-search" className="sr-only">Search ledger</label>
        <input id="ledger-search" name="q" defaultValue={q} className="input max-w-md" placeholder="Reference, description, customer name, or email…" maxLength={80} />
        <button type="submit" className="btn btn-primary sm:px-6">Search</button>
        {q ? <Link href="/admin/ledger" className="btn btn-secondary">Clear</Link> : null}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={q ? "No ledger entries match your search" : "No wallet transactions yet"}
          description={q ? "Try a shorter reference or customer email, or clear the search." : "When customers add funds, buy numbers, receive refunds or referral rewards, or when staff adjust a balance, the entries appear here."}
          action={q ? <Link href="/admin/ledger" className="btn btn-primary btn-sm">Clear search</Link> : undefined}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">Type</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Customer</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Description and reference</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Date</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Amount</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Balance after</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const credit = row.direction === "credit";
                    return (
                      <tr key={row.id} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium ${credit ? "text-[#9cebcf]" : "text-[#ffb2be]"}`}>
                            <span className={`grid size-7 place-items-center rounded-lg ${credit ? "bg-success/12 text-success" : "bg-danger/12 text-danger"}`}>
                              {credit ? <ArrowDownLeft className="size-3.5" aria-hidden="true" /> : <ArrowUpRight className="size-3.5" aria-hidden="true" />}
                            </span>
                            {TYPE_LABELS[row.type] || statusLabel(row.type)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[160px] truncate text-[#d7dcf2]">{row.user_name}</p>
                          <p className="max-w-[180px] truncate text-xs text-muted">{row.user_email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[320px] text-[#d7dcf2]">{row.description}</p>
                          <p className="mt-0.5 max-w-[320px] break-all font-mono text-[0.68rem] text-muted">{row.reference}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(row.created_at, true)}</td>
                        <td className={`whitespace-nowrap px-5 py-4 text-end font-semibold ${credit ? "text-success" : "text-[#ff9baa]"}`}>
                          {credit ? "+" : "−"}{formatMoney(row.amount_minor, row.currency)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-end text-[#c3cbe0]">{formatMoney(row.balance_after_minor, row.currency)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
            <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} entr{total === 1 ? "y" : "ies"}</p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                {page > 1 ? <Link href={href(page - 1)} className="btn btn-secondary btn-sm">Previous</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Previous</span>}
                <span>Page {page} of {totalPages}</span>
                {page < totalPages ? <Link href={href(page + 1)} className="btn btn-secondary btn-sm">Next</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next</span>}
              </div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
