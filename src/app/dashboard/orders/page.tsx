import type { Metadata } from "next";
import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { EmptyState } from "@/components/EmptyState";
import { countUserOrdersByStatus, listUserOrders } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";
import { statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "My Orders" };

const STATUSES = ["all", "active", "waiting_provider", "processing", "completed", "refund_pending", "refunded", "expired", "cancelled", "failed"];
const PAGE_SIZE = 12;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const session = await requirePageUser("/dashboard/orders");
  const params = await searchParams;
  const status = params.status && STATUSES.includes(params.status) ? params.status : "all";
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const counts = countUserOrdersByStatus(session.id);
  const { orders, total } = listUserOrders(session.id, { status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(nextStatus: string, nextPage = 1) {
    const qs = new URLSearchParams();
    if (nextStatus !== "all") qs.set("status", nextStatus);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const query = qs.toString();
    return `/dashboard/orders${query ? `?${query}` : ""}`;
  }

  return (
    <>
      <DashboardHeader
        title="My orders"
        description="Every order you have ever placed, with its current status. Open an order to see the number, messages, history, and available actions."
        actions={<Link href="/marketplace" className="btn btn-primary btn-sm">Buy a number</Link>}
      />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
        {STATUSES.filter((item) => item === "all" || (counts[item] || 0) > 0).map((item) => {
          const active = status === item;
          return (
            <Link
              key={item}
              href={href(item)}
              role="tab"
              aria-selected={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-accent/45 bg-accent/15 text-ink"
                  : "border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {statusLabel(item)} <span className="ms-1 opacity-70">{counts[item] || 0}</span>
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={status === "all" ? "You have not placed any orders yet" : `No ${statusLabel(status).toLowerCase()} orders`}
          description={
            status === "all"
              ? "When you buy a virtual number, it appears here with its real status and history. The marketplace only shows offers with verified stock."
              : "Try a different status filter, or return to all orders to see your complete history."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/marketplace" className="btn btn-primary btn-sm">Explore marketplace</Link>
              {status !== "all" ? <Link href="/dashboard/orders" className="btn btn-secondary btn-sm">Show all orders</Link> : null}
            </div>
          }
        />
      ) : (
        <>
          <OrdersTable orders={orders} />
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
            <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} order{total === 1 ? "" : "s"}</p>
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
