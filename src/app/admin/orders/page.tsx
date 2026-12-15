import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { AdminOrdersTable } from "@/components/admin/AdminOrdersTable";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { getAdminMetrics, isOrderStatus, listAdminOrders } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Orders" };

const STATUSES = ["all", "processing", "waiting_provider", "active", "completed", "refund_pending", "refunded", "expired", "cancelled", "failed"];
const PAGE_SIZE = 20;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requirePageAdmin("/admin/orders");
  const params = await searchParams;
  const status = params.status && isOrderStatus(params.status) && STATUSES.includes(params.status) ? params.status : "all";
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const metrics = getAdminMetrics();
  const { orders, total } = listAdminOrders({ status, q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(nextStatus: string, nextPage = 1, nextQ = q) {
    const qs = new URLSearchParams();
    if (nextStatus !== "all") qs.set("status", nextStatus);
    if (nextQ) qs.set("q", nextQ);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const query = qs.toString();
    return `/admin/orders${query ? `?${query}` : ""}`;
  }

  return (
    <>
      <DashboardHeader
        title="Orders"
        description="Every order on the platform. Phone numbers are masked for staff, and message content is not shown here."
      />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
        {STATUSES.filter((item) => item === "all" || (metrics.orderCounts[item] || 0) > 0).map((item) => {
          const active = status === item;
          return (
            <Link
              key={item}
              href={href(item)}
              role="tab"
              aria-selected={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active ? "border-accent/45 bg-accent/15 text-ink" : "border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {statusLabel(item)} <span className="ms-1 opacity-70">{item === "all" ? metrics.orderCounts.all || 0 : metrics.orderCounts[item] || 0}</span>
            </Link>
          );
        })}
      </div>

      <form action="/admin/orders" method="get" className="mb-5 flex flex-col gap-2 sm:flex-row" role="search">
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <label htmlFor="admin-order-search" className="sr-only">Search orders</label>
        <input id="admin-order-search" name="q" defaultValue={q} className="input max-w-md" placeholder="Order code, customer name, or email…" maxLength={80} />
        <button type="submit" className="btn btn-primary sm:px-6">Search</button>
        {q ? <Link href={href(status, 1, "")} className="btn btn-secondary">Clear</Link> : null}
      </form>

      {orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders match these filters"
          description="Try another status, clear the search, or show all orders to see the full list."
          action={<Link href="/admin/orders" className="btn btn-primary btn-sm">Show all orders</Link>}
        />
      ) : (
        <>
          <AdminOrdersTable orders={orders} />
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
            <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} order{total === 1 ? "" : "s"}{q ? ` for “${q}”` : ""}</p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                {page > 1 ? <Link href={href(status, page - 1)} className="btn btn-secondary btn-sm">Previous</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Previous</span>}
                <span>Page {page} of {totalPages}</span>
                {page < totalPages ? <Link href={href(status, page + 1)} className="btn btn-secondary btn-sm">Next</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next</span>}
              </div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
