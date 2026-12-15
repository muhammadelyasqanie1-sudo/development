import type { Metadata } from "next";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { WalletPanel, type PaymentView } from "@/components/dashboard/WalletPanel";
import { requirePageUser } from "@/lib/auth";
import { isStripeConfigured, listPaymentsForUser } from "@/lib/payments/stripe";
import { getWalletBalance } from "@/lib/wallet";

export const metadata: Metadata = { title: "Wallet" };

export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string | string[]; canceled?: string }>;
}) {
  const session = await requirePageUser("/dashboard/wallet");
  const params = await searchParams;
  const rawPayment = Array.isArray(params.payment) ? params.payment[0] : params.payment;
  const paymentParam = (rawPayment || "").slice(0, 80);
  const canceled = params.canceled === "1";
  const balanceMinor = getWalletBalance(session.id);
  const stripeReady = isStripeConfigured();
  const payments: PaymentView[] = listPaymentsForUser(session.id, 25).map((row) => ({
    id: row.id,
    amountMinor: row.amount_minor,
    currency: row.currency,
    status: row.status,
    createdAt: row.created_at,
    paidAt: row.paid_at,
  }));

  return (
    <>
      <DashboardHeader
        title="Wallet"
        description="Your wallet is the only way to pay for orders. It holds USD in whole cents, and every change is recorded with a reference."
      />
      <WalletPanel
        stripeReady={stripeReady}
        balanceMinor={balanceMinor}
        payments={payments}
        paymentParam={paymentParam}
        canceled={canceled}
      />
    </>
  );
}
