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
      <DashboardHeader title="Active numbers" description="Numbers currently rented on your account." actions={<Link href="/marketplace" className="btn btn-primary btn-sm">Buy another number</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Active now</p><p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{orders.length}</p></div>
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Expiring within 24 hours</p><p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{expiringSoon}</p></div>
        <div className="card p-5"><p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Waiting for provider</p><p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{waiting.length}</p></div>
      </div>
      {orders.length === 0 ? <EmptyState icon={PhoneCall} title="No active numbers right now" description="When you buy a number and the provider assigns it, it appears here with its expiry time." action={<Link href="/marketplace" className="btn btn-primary btn-sm">Explore marketplace</Link>} /> : null}
    </>
  );
}
