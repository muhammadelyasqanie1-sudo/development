import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock3, CreditCard, FileText, Headset, Package, ReceiptText, Server, Users } from "lucide-react";
import Link from "next/link";
import { AdminOrdersTable } from "@/components/admin/AdminOrdersTable";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { getAdminMetrics, listAdminOrders, listAdminRefunds, listAdminTickets, listProviders } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate, formatMoney, statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  await requirePageAdmin("/admin");
  const metrics = getAdminMetrics();
  const waitingOrders = listAdminOrders({ status: "waiting_provider", limit: 5 }).orders;
  const pendingRefunds = listAdminRefunds().filter((refund) => refund.status === "requested");
  const tickets = listAdminTickets({ limit: 100 }).tickets.filter((ticket) => ticket.status === "open" || ticket.status === "in_progress");
  const providers = listProviders();

  return (
    <>
      <DashboardHeader
        title="Admin overview"
        description="Live platform state from the database, with the items that need staff attention first."
        actions={<Link href="/admin/orders?status=waiting_provider" className="btn btn-primary btn-sm">Orders waiting for provider</Link>}
      />

      {metrics.liveOffers === 0 ? (
        <div className="mb-6 flex items-start gap-3 rounded-[16px] border border-warning/25 bg-warning/[0.08] p-4 text-sm leading-relaxed text-[#ffe1a8]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            No live offers are available to customers right now. Add verified stock under{" "}
            <Link href="/admin/inventory" className="font-semibold underline underline-offset-2">Offers &amp; stock</Link> and make sure its provider is enabled. The public marketplace shows an honest empty state until then.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-[0.1em] text-muted">Wallet purchases <CreditCard className="size-4 text-accent-2" aria-hidden="true" /></p>
          <p className="mt-3 text-[1.8rem] font-semibold tracking-tight text-ink">{formatMoney(metrics.grossPurchasedMinor)}</p>
          <p className="mt-1 text-xs text-muted">Active, completed, and expired orders</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-[0.1em] text-muted">Paid deposits <CreditCard className="size-4 text-success" aria-hidden="true" /></p>
          <p className="mt-3 text-[1.8rem] font-semibold tracking-tight text-ink">{formatMoney(metrics.depositsPaidMinor)}</p>
          <p className="mt-1 text-xs text-muted">Confirmed by Stripe webhook</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-[0.1em] text-muted">Users <Users className="size-4 text-accent-2" aria-hidden="true" /></p>
          <p className="mt-3 text-[1.8rem] font-semibold tracking-tight text-ink">{metrics.users}</p>
          <p className="mt-1 text-xs text-muted">{metrics.admins} admin · {metrics.supportStaff} support</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-[0.1em] text-muted">Live offers <Package className="size-4 text-accent-2" aria-hidden="true" /></p>
          <p className="mt-3 text-[1.8rem] font-semibold tracking-tight text-ink">{metrics.liveOffers}</p>
          <p className="mt-1 text-xs text-muted">{metrics.totalOffers} total · {metrics.enabledProviders} provider{metrics.enabledProviders === 1 ? "" : "s"} enabled</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/payments" className="card card-hover flex items-center justify-between gap-3 p-4">
          <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Pending refunds</p><p className="mt-1.5 text-2xl font-semibold text-ink">{metrics.pendingRefunds}</p></div>
          <CreditCard className={`size-5 ${metrics.pendingRefunds > 0 ? "text-warning" : "text-muted"}`} aria-hidden="true" />
        </Link>
        <Link href="/admin/support" className="card card-hover flex items-center justify-between gap-3 p-4">
          <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Open tickets</p><p className="mt-1.5 text-2xl font-semibold text-ink">{metrics.openTickets}</p></div>
          <Headset className={`size-5 ${metrics.openTickets > 0 ? "text-warning" : "text-muted"}`} aria-hidden="true" />
        </Link>
        <Link href="/admin/orders?status=waiting_provider" className="card card-hover flex items-center justify-between gap-3 p-4">
          <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Waiting for provider</p><p className="mt-1.5 text-2xl font-semibold text-ink">{metrics.waitingProvider}</p></div>
          <Clock3 className={`size-5 ${metrics.waitingProvider > 0 ? "text-warning" : "text-muted"}`} aria-hidden="true" />
        </Link>
        <Link href="/admin/content" className="card card-hover flex items-center justify-between gap-3 p-4">
          <div><p className="text-xs uppercase tracking-[0.08em] text-muted">Reviews to moderate</p><p className="mt-1.5 text-2xl font-semibold text-ink">{metrics.pendingReviews}</p></div>
          <FileText className={`size-5 ${metrics.pendingReviews > 0 ? "text-warning" : "text-muted"}`} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.6fr] xl:items-start">
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-ink">Orders needing attention</h2>
              <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">All orders <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" /></Link>
            </div>
            {waitingOrders.length === 0 ? (
              <div className="card flex items-center gap-3 p-5 text-sm text-muted">
                <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" /> No orders are waiting for a provider number right now.
              </div>
            ) : (
              <AdminOrdersTable orders={waitingOrders} />
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="text-base font-semibold text-ink">Refund requests</h2>
              <Link href="/admin/payments" className="text-xs font-medium text-[#b9b3ff] hover:text-accent-2">Review all</Link>
            </div>
            {pendingRefunds.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No refund requests are waiting for a decision.</p>
            ) : (
              <ul className="divide-y divide-line">
                {pendingRefunds.slice(0, 5).map((refund) => (
                  <li key={refund.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{refund.order_code} · {formatMoney(refund.amount_minor, refund.currency)}</p>
                      <p className="mt-0.5 text-xs text-muted">{refund.user_name} ({refund.user_email}) · {formatDate(refund.created_at, true)}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-[#aab4cb]">Reason: {refund.reason}</p>
                    </div>
                    <Link href="/admin/payments" className="btn btn-secondary btn-sm shrink-0">Decide</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Headset className="size-4 text-accent-2" aria-hidden="true" /> Open tickets</h2>
              <Link href="/admin/support" className="text-xs font-medium text-[#b9b3ff] hover:text-accent-2">All tickets</Link>
            </div>
            {tickets.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No open or in-progress support tickets.</p>
            ) : (
              <ul className="divide-y divide-line">
                {tickets.slice(0, 5).map((ticket) => (
                  <li key={ticket.id} className="px-5 py-3.5">
                    <Link href={`/admin/support/${ticket.id}`} className="group block">
                      <p className="line-clamp-1 text-sm font-medium text-ink group-hover:text-accent-2">{ticket.subject}</p>
                      <p className="mt-0.5 text-xs text-muted">{ticket.ticket_code} · {ticket.user_name} · {statusLabel(ticket.priority)} priority</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Server className="size-4 text-accent-2" aria-hidden="true" /> Providers</h2>
            <ul className="mt-3 space-y-3">
              {providers.map((provider) => (
                <li key={provider.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{provider.name}</p>
                    <p className="mt-0.5 text-xs text-muted">Adapter: {provider.adapter}{provider.last_checked_at ? ` · Checked ${formatDate(provider.last_checked_at, true)}` : ""}</p>
                    {provider.last_error ? <p className="mt-1 text-xs leading-relaxed text-[#ff9baa]">{provider.last_error}</p> : null}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className={`badge ${provider.enabled ? "badge-success" : "badge-neutral"}`}>{provider.enabled ? "Enabled" : "Disabled"}</span>
                    <span className="text-[0.68rem] text-muted">{statusLabel(provider.health_status)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/admin/settings" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
              <ReceiptText className="size-3.5" aria-hidden="true" /> Manage providers and platform settings
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
