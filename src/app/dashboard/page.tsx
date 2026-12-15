import type { Metadata } from "next";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, BadgeCheck, Bell, Headset, MailWarning, PhoneCall, Plus, ReceiptText, ShoppingBag, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { ResendVerification } from "@/components/dashboard/ResendVerification";
import { EmptyState } from "@/components/EmptyState";
import { countUserOrdersByStatus, getUnreadNotificationCount, listUserOrders } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { listWalletTransactions, getWalletBalance } from "@/lib/wallet";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await requirePageUser("/dashboard");
  const counts = countUserOrdersByStatus(session.id);
  const { orders } = listUserOrders(session.id, { limit: 5 });
  const balance = getWalletBalance(session.id);
  const unread = getUnreadNotificationCount(session.id);
  const transactions = listWalletTransactions(session.id, 4);
  const openOrders = (counts.processing || 0) + (counts.waiting_provider || 0) + (counts.refund_pending || 0);
  const firstName = session.name.split(/\s+/)[0] || session.name;

  return (
    <>
      <DashboardHeader
        title={`Welcome back, ${firstName}`}
        description="This is the live state of your wallet, numbers, and orders. Nothing here is simulated."
        actions={
          <>
            <Link href="/marketplace" className="btn btn-primary btn-sm">
              <ShoppingBag className="size-3.5" aria-hidden="true" /> Explore numbers
            </Link>
            <Link href="/dashboard/wallet" className="btn btn-secondary btn-sm">
              <Plus className="size-3.5" aria-hidden="true" /> Add funds
            </Link>
          </>
        }
      />

      {!session.emailVerifiedAt ? (
        <div className="mb-6 flex flex-col gap-3 rounded-[16px] border border-warning/25 bg-warning/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <MailWarning className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#ffe1a8]">Your email address is not verified yet</p>
              <p className="mt-1 text-xs leading-relaxed text-[#d9c39b]">
                You can still use your account. Verify your email to secure recovery. If email delivery is not configured, no message will arrive.
              </p>
            </div>
          </div>
          <ResendVerification />
        </div>
      ) : null}

      {counts.refund_pending > 0 ? (
        <div className="mb-6 flex items-center gap-3 rounded-[16px] border border-warning/25 bg-warning/[0.08] p-4 text-sm text-[#ffe1a8]">
          <ReceiptText className="size-4 shrink-0" aria-hidden="true" />
          <p>
            {counts.refund_pending} order{counts.refund_pending === 1 ? " has" : "s have"} a refund request under review.{" "}
            <Link href="/dashboard/orders?status=refund_pending" className="font-semibold underline underline-offset-2">View orders</Link>
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card relative overflow-hidden p-5">
          <div className="pointer-events-none absolute -end-8 -top-10 size-32 rounded-full bg-accent/20 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Wallet balance</p>
            <Wallet className="size-4 text-accent-2" aria-hidden="true" />
          </div>
          <p className="relative mt-3 text-[1.9rem] font-semibold tracking-tight text-ink">{formatMoney(balance)}</p>
          <Link href="/dashboard/wallet" className="relative mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
            Add funds <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Active numbers</p>
            <PhoneCall className="size-4 text-success" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[1.9rem] font-semibold tracking-tight text-ink">{counts.active || 0}</p>
          <Link href="/dashboard/active" className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
            Manage active numbers <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">In progress</p>
            <Bell className="size-4 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[1.9rem] font-semibold tracking-tight text-ink">{openOrders}</p>
          <p className="mt-2 text-xs text-muted">Processing, waiting for provider, or under refund review</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Completed orders</p>
            <BadgeCheck className="size-4 text-success" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[1.9rem] font-semibold tracking-tight text-ink">{counts.completed || 0}</p>
          <Link href="/dashboard/orders?status=completed" className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
            View completed <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_0.85fr]">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-ink">Recent orders</h2>
            <Link href="/dashboard/orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
              All orders <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No orders yet"
              description="When you buy a number, the order, its status history, and its messages appear here. Browse the marketplace to see what is verified today."
              action={<Link href="/marketplace" className="btn btn-primary btn-sm">Explore marketplace</Link>}
            />
          ) : (
            <OrdersTable orders={orders} />
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-base font-semibold text-ink">Quick actions</h2>
            <div className="mt-4 grid gap-2">
              <Link href="/dashboard/active" className="flex items-center gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3 text-sm text-[#c3cbe0] transition hover:border-line-strong hover:text-ink">
                <PhoneCall className="size-4 text-success" aria-hidden="true" /> Active numbers
                <ArrowRight className="ms-auto size-3.5 text-muted rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link href="/dashboard/referrals" className="flex items-center gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3 text-sm text-[#c3cbe0] transition hover:border-line-strong hover:text-ink">
                <Sparkles className="size-4 text-accent-2" aria-hidden="true" /> Invite and earn
                <ArrowRight className="ms-auto size-3.5 text-muted rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link href="/dashboard/support" className="flex items-center gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3 text-sm text-[#c3cbe0] transition hover:border-line-strong hover:text-ink">
                <Headset className="size-4 text-warning" aria-hidden="true" /> Get support
                <ArrowRight className="ms-auto size-3.5 text-muted rtl:rotate-180" aria-hidden="true" />
              </Link>
              <Link href="/dashboard/notifications" className="flex items-center gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3 text-sm text-[#c3cbe0] transition hover:border-line-strong hover:text-ink">
                <Bell className="size-4 text-accent-2" aria-hidden="true" /> Notifications
                {unread > 0 ? <span className="ms-auto rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-white">{unread}</span> : <ArrowRight className="ms-auto size-3.5 text-muted rtl:rotate-180" aria-hidden="true" />}
              </Link>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Recent wallet activity</h2>
              <Link href="/dashboard/transactions" className="text-xs font-medium text-[#b9b3ff] hover:text-accent-2">Ledger</Link>
            </div>
            {transactions.length === 0 ? (
              <p className="mt-4 rounded-[12px] border border-dashed border-line p-4 text-xs leading-relaxed text-muted">
                No wallet activity yet. Deposits, purchases, refunds, and referral rewards will be listed here with a reference.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {transactions.map((tx) => {
                  const credit = tx.direction === "credit";
                  return (
                    <li key={String(tx.id)} className="flex items-start justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${credit ? "bg-success/12 text-success" : "bg-danger/12 text-danger"}`}>
                          {credit ? <ArrowDownLeft className="size-3.5" aria-hidden="true" /> : <ArrowUpRight className="size-3.5" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm text-[#d7dcf2]">{String(tx.description)}</p>
                          <p className="mt-0.5 text-xs text-muted">{formatDate(Number(tx.created_at), true)}</p>
                        </div>
                      </div>
                      <p className={`shrink-0 text-sm font-semibold ${credit ? "text-success" : "text-[#ff9baa]"}`}>
                        {credit ? "+" : "−"}{formatMoney(Number(tx.amount_minor), String(tx.currency || "USD"))}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
