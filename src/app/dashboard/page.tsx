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
      <DashboardHeader title={`Welcome back, ${firstName}`} description="This is the live state of your wallet, numbers, and orders." actions={<><Link href="/marketplace" className="btn btn-primary btn-sm"><ShoppingBag className="size-3.5" aria-hidden="true" /> Explore numbers</Link><Link href="/dashboard/wallet" className="btn btn-secondary btn-sm"><Plus className="size-3.5" aria-hidden="true" /> Add funds</Link></>} />
      {!session.emailVerifiedAt ? <div className="mb-6 flex flex-col gap-3 rounded-[16px] border border-warning/25 bg-warning/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><MailWarning className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" /><div><p className="text-sm font-semibold text-[#ffe1a8]">Your email address is not verified yet</p><p className="mt-1 text-xs leading-relaxed text-[#d9c39b]">You can still use your account. Verify your email to secure recovery.</p></div></div><ResendVerification /></div> : null}
    </>
  );
}
