import type { Metadata } from "next";
import { ArrowRight, Clock3, PhoneCall } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { requirePageUser } from "@/lib/auth";
import { getActiveNumbersSummary } from "@/lib/account-data";
import { durationLabel, formatDate, formatMoney, numberTypeLabel, timeRemaining } from "@/lib/format";

export const metadata: Metadata = { title: "Active Numbers" };

export default async function ActiveNumbersPage() {
  const session = await requirePageUser("/dashboard/active");
  const { orders, waiting, now, expiringSoon } = getActiveNumbersSummary(session.id);

  return (
    <>
      <DashboardHeader
        title="Active numbers"
        description="Numbers currently rented on your account. Open an order to view the full number, inbound messages, and expiry timer."
        actions={<Link href="/marketplace" className="btn btn-primary btn-sm">Buy another number</Link>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Active now</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{orders.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Expiring within 24 hours</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{expiringSoon}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Waiting for provider</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{waiting.length}</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title="No active numbers right now"
          description="When you buy a number and the provider assigns it, it appears here with its expiry time. Only numbers with verified stock are listed in the marketplace."
          action={<Link href="/marketplace" className="btn btn-primary btn-sm">Explore marketplace</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const soon = Boolean(order.expires_at && order.expires_at - now <= 24 * 60 * 60 * 1000);
            return (
              <Link key={order.id} href={`/dashboard/orders/${order.id}`} className="card card-hover group flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="text-3xl" aria-hidden="true">{order.country_flag}</span>
                    <div>
                      <h2 className="text-base font-semibold text-ink">{order.service_name}</h2>
                      <p className="mt-0.5 text-xs text-muted">{order.country_name} · {numberTypeLabel(order.number_type)} · {durationLabel(order.duration_minutes)}</p>
                    </div>
                  </div>
                  <span className={`badge ${soon ? "badge-warning" : "badge-success"}`}>
                    {soon ? "Expiring soon" : "Active"}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.1em] text-muted"><Clock3 className="size-3" aria-hidden="true" /> Time remaining</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{timeRemaining(order.expires_at, now)}</p>
                  </div>
                  <div>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-muted">Expires</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{formatDate(order.expires_at, true)}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-muted">{order.order_code}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#b9b3ff] transition group-hover:text-accent-2">
                    Open order <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {waiting.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-base font-semibold text-ink">Waiting for the provider</h2>
          <p className="mt-1 text-sm text-muted">These orders are paid but do not have an assigned number yet. You can cancel any of them for a full wallet refund.</p>
          <div className="mt-4 space-y-2">
            {waiting.map((order) => (
              <Link key={order.id} href={`/dashboard/orders/${order.id}`} className="card flex items-center justify-between gap-3 p-4 transition hover:border-line-strong">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{order.country_flag} {order.service_name} · {order.country_name}</p>
                  <p className="mt-0.5 text-xs text-muted">{order.order_code} · {formatMoney(order.amount_minor, order.currency)} · placed {formatDate(order.created_at, true)}</p>
                </div>
                <span className="badge badge-warning shrink-0">Waiting</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
