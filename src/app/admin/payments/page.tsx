import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { RefundPanel } from "@/components/admin/RefundPanel";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { listAdminPayments, listAdminRefunds } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Payments & Refunds" };

export default async function AdminPaymentsPage() {
  await requirePageAdmin("/admin/payments");
  const refunds = listAdminRefunds();
  const payments = listAdminPayments(60);
  const paid = payments.filter((payment) => payment.status === "paid");
  const totalPaid = paid.reduce((sum, payment) => sum + payment.amount_minor, 0);

  return (
    <>
      <DashboardHeader
        title="Payments & refunds"
        description="Stripe deposits and wallet refunds. Card payments are credited only by a verified Stripe webhook; refunds return to the customer wallet."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Paid deposits (latest {payments.length})</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(totalPaid)}</p>
          <p className="mt-1 text-xs text-muted">{paid.length} paid payment{paid.length === 1 ? "" : "s"}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Refunds awaiting decision</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{refunds.filter((refund) => refund.status === "requested").length}</p>
          <p className="mt-1 text-xs text-muted">Approve or reject in the panel below</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Completed refunds</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{refunds.filter((refund) => refund.status === "completed").length}</p>
          <p className="mt-1 text-xs text-muted">Credited back to customer wallets</p>
        </div>
      </div>

      <div className="mt-6">
        <RefundPanel refunds={refunds} />
      </div>

      <section className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold tracking-tight text-ink">
          <CreditCard className="size-4 text-accent-2" aria-hidden="true" /> Card deposits
        </h2>
        {payments.length === 0 ? (
          <div className="card p-8 text-center text-sm text-muted">
            No card deposits have been started. When Stripe is configured and a customer adds funds, payments appear here with their webhook-confirmed status.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">Payment</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Customer</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Amount</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Stripe session</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Created</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id} className="border-b border-line/70 last:border-0">
                      <td className="px-5 py-4"><p className="break-all font-mono text-xs text-ink">{payment.id}</p><p className="mt-0.5 text-xs text-muted">{payment.provider}</p></td>
                      <td className="px-5 py-4"><p className="text-[#d7dcf2]">{payment.user_name}</p><p className="text-xs text-muted">{payment.user_email}</p></td>
                      <td className="whitespace-nowrap px-5 py-4 text-end font-semibold text-ink">{formatMoney(payment.amount_minor, payment.currency)}</td>
                      <td className="px-5 py-4"><StatusBadge status={payment.status} /></td>
                      <td className="px-5 py-4"><p className="max-w-[180px] truncate font-mono text-[0.68rem] text-muted" title={payment.provider_payment_id || ""}>{payment.provider_payment_id || "Not created"}</p></td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(payment.created_at, true)}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(payment.paid_at, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Deposits are never marked paid from the browser redirect. A customer can use Check status on the wallet page if the webhook is delayed; that asks Stripe for the session status on the server.
        </p>
      </section>
    </>
  );
}
