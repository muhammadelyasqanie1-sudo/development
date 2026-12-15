import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import type { OrderListRow } from "@/lib/account-data";
import { durationLabel, formatDate, formatMoney, numberTypeLabel } from "@/lib/format";

export function OrdersTable({ orders, hrefBase = "/dashboard/orders" }: { orders: OrderListRow[]; hrefBase?: string }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line text-start text-[0.68rem] uppercase tracking-[0.1em] text-muted">
              <th className="px-5 py-3.5 text-start font-semibold">Order</th>
              <th className="px-5 py-3.5 text-start font-semibold">Item</th>
              <th className="px-5 py-3.5 text-start font-semibold">Type</th>
              <th className="px-5 py-3.5 text-end font-semibold">Amount</th>
              <th className="px-5 py-3.5 text-start font-semibold">Status</th>
              <th className="px-5 py-3.5 text-end font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-4">
                  <p className="font-mono text-xs font-medium text-ink">{order.order_code}</p>
                  <p className="mt-1 text-xs text-muted">{formatDate(order.created_at, true)}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="flex items-center gap-2 font-medium text-ink">
                    <span aria-hidden="true">{order.country_flag}</span> {order.service_name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{order.country_name}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="text-[#c3cbe0]">{numberTypeLabel(order.number_type)}</p>
                  <p className="mt-0.5 text-xs text-muted">{durationLabel(order.duration_minutes)}</p>
                </td>
                <td className="px-5 py-4 text-end font-semibold text-ink">{formatMoney(order.amount_minor, order.currency)}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={order.status} />
                  {order.failure_reason ? (
                    <p className="mt-1 max-w-[180px] truncate text-xs text-[#ff9baa]" title={order.failure_reason}>{order.failure_reason}</p>
                  ) : null}
                </td>
                <td className="px-5 py-4 text-end">
                  <Link href={`${hrefBase}/${order.id}`} className="btn btn-secondary btn-sm">
                    View <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
