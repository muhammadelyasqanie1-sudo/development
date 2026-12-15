import type { Metadata } from "next";
import { ArrowLeft, History, Info, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminOrderActions } from "@/components/admin/AdminOrderActions";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { getDb } from "@/lib/db";
import { getOrderDetail } from "@/lib/orders";
import { requirePageAdmin } from "@/lib/auth";
import { durationLabel, formatDate, formatMoney, numberTypeLabel, statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Order Detail" };

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageAdmin("/admin/orders");
  const { id } = await params;
  const order = getOrderDetail(id, { id: session.id, role: session.role });
  if (!order) notFound();
  const owner = getDb().prepare("SELECT name, email FROM users WHERE id = ?").get(order.userId) as { name: string; email: string } | undefined;

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
        <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> Back to orders
      </Link>
      <DashboardHeader
        title={`Order ${order.orderCode}`}
        description={`${order.serviceName} · ${order.countryName} · placed ${formatDate(order.createdAt, true)}`}
        actions={<StatusBadge status={order.status} />}
      />

      <div className="mb-6 flex items-start gap-3 rounded-[16px] border border-line bg-white/[0.02] p-4 text-xs leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
        <p>Staff view: the phone number is masked and inbound message content is hidden. Never ask a customer for their password, card number, or full OTP.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
        <div className="space-y-6">
          <section className="card-premium p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="text-3xl" aria-hidden="true">{order.countryFlag}</span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Number</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-ink" dir="ltr">{order.phoneNumber || "Not assigned"}</p>
                </div>
              </div>
              <span className={`badge ${order.phoneNumber ? "badge-success" : "badge-neutral"}`}>{order.phoneNumber ? "Assigned (masked)" : "No number yet"}</span>
            </div>
            <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Type</dt><dd className="mt-1 font-medium text-ink">{numberTypeLabel(order.numberType)} · {durationLabel(order.durationMinutes)}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Provider</dt><dd className="mt-1 font-medium text-ink">{order.providerName} ({order.providerId})</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Activated</dt><dd className="mt-1 font-medium text-ink">{formatDate(order.activatedAt, true)}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Expires</dt><dd className="mt-1 font-medium text-ink">{formatDate(order.expiresAt, true)}</dd></div>
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Phone className="size-4 text-accent-2" aria-hidden="true" /> Messages</h2>
              <span className="badge badge-neutral">{order.messageCount} stored</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Inbound message content is private to the customer and is not shown in the staff view. For manual orders, you can record a forwarded inbound message in the actions panel. Never add content the customer did not receive.
            </p>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><History className="size-4 text-accent-2" aria-hidden="true" /> Order timeline</h2>
            <ol className="mt-5">
              {order.events.map((event, index) => (
                <li key={event.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                  {index < order.events.length - 1 ? <span className="absolute start-[7px] top-5 h-[calc(100%-12px)] w-px bg-line" aria-hidden="true" /> : null}
                  <span className="relative mt-1 size-[15px] shrink-0 rounded-full border-2 border-[#0d1220] bg-accent" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">{statusLabel(event.toStatus)}</p>
                      <span className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">{event.actorType}</span>
                      <span className="text-xs text-muted">· {formatDate(event.createdAt, true)}</span>
                    </div>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{event.message}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Customer and payment</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Customer</dt><dd className="mt-1 font-medium text-ink">{owner?.name || "Unknown"}</dd><dd className="text-xs text-muted">{owner?.email || order.userId}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Order ID</dt><dd className="mt-1 break-all font-mono text-xs text-[#c3cbe0]">{order.id}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Paid from wallet</dt><dd className="mt-1 font-semibold text-ink">{formatMoney(order.amountMinor, order.currency)}</dd></div>
              {order.providerStatus ? <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Provider status</dt><dd className="mt-1 font-mono text-xs text-[#c3cbe0]">{order.providerStatus}</dd></div> : null}
              {order.failureReason ? <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Failure reason</dt><dd className="mt-1 text-xs leading-relaxed text-[#ff9baa]">{order.failureReason}</dd></div> : null}
              {order.refund ? (
                <div className="rounded-[12px] border border-line bg-white/[0.025] p-3.5">
                  <div className="flex items-center justify-between gap-2"><dt className="text-xs uppercase tracking-[0.08em] text-muted">Refund</dt><dd><StatusBadge status={order.refund.status} /></dd></div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">Reason: {order.refund.reason}</p>
                  {order.refund.adminNote ? <p className="mt-1 text-xs leading-relaxed text-muted">Admin note: {order.refund.adminNote}</p> : null}
                  <p className="mt-1.5 text-[0.68rem] text-muted">Requested {formatDate(order.refund.createdAt, true)}{order.refund.processedAt ? ` · Processed ${formatDate(order.refund.processedAt, true)}` : ""}</p>
                </div>
              ) : null}
            </dl>
            {owner ? <Link href={`/admin/users?q=${encodeURIComponent(owner.email)}`} className="mt-4 inline-block text-xs font-medium text-accent-2 hover:underline">Find this customer in Users</Link> : null}
          </section>

          <AdminOrderActions orderId={order.id} status={order.status} providerId={order.providerId} refund={order.refund ? { id: order.refund.id, status: order.refund.status } : null} />

          <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-accent-2" aria-hidden="true" />
            Staff actions are written to the audit log with your account ID.
          </div>
        </div>
      </div>
    </>
  );
}
