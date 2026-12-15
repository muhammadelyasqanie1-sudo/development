import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import type { AdminOrderRow } from "@/lib/admin-data";
import { formatDate, formatMoney } from "@/lib/format";

export function AdminOrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
              <th className="px-5 py-3.5 text-start font-semibold">Order</th>
              <th className="px-5 py-3.5 text-start font-semibold">Customer</th>
              <th className="px-5 py-3.5 text-start font-semibold">Item</th>
              <th className="px-5 py-3.5 text-end font-semibold">Amount</th>
              <th className="px-5 py-3.5 text-start font-semibold">Status</th>
              <th className="px-5 py-3.5 text-start font-semibold">Created</th>
              <th className="px-5 py-3.5 text-end font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-4">
                  <p className="font-mono text-xs font-medium text-ink">{order.order_code}</p>
                  <p className="mt-0.5 text-xs text-muted">{order.provider_id}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="max-w-[180px] truncate text-sm text-[#d7dcf2]">{order.user_name}</p>
                  <p className="max-w-[180px] truncate text-xs text-muted">{order.user_email}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="flex items-center gap-2 text-[#d7dcf2]"><span aria-hidden="true">{order.country_flag}</span> {order.service_name}</p>
                  <p className="mt-0.5 text-xs text-muted">{order.country_name}</p>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-end font-semibold text-ink">{formatMoney(order.amount_minor, order.currency)}</td>
                <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(order.created_at, true)}</td>
                <td className="px-5 py-4 text-end">
                  <Link href={`/admin/orders/${order.id}`} className="btn btn-secondary btn-sm">
                    Open <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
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
