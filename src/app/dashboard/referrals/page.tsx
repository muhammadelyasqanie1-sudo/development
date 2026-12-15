import type { Metadata } from "next";
import { CheckCircle2, Gift, Users } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/StatusBadge";
import { listUserReferrals } from "@/lib/account-data";
import { requirePageUser } from "@/lib/auth";
import { getPublicSettings } from "@/lib/catalog";
import { appUrl } from "@/lib/email";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Referrals" };

export default async function ReferralsPage() {
  const session = await requirePageUser("/dashboard/referrals");
  const settings = getPublicSettings();
  const referrals = listUserReferrals(session.id);
  const link = `${appUrl()}/register?ref=${encodeURIComponent(session.referralCode)}`;
  const qualified = referrals.filter((r) => r.status === "qualified" || r.status === "rewarded").length;
  const rewarded = referrals.filter((r) => r.status === "rewarded");
  const earned = rewarded.reduce((sum, r) => sum + r.reward_minor, 0);

  return (
    <>
      <DashboardHeader title="Referrals" description="Share your code with new customers. Rewards are credited to your wallet only after a referred customer completes their first paid activation." />
    </>
  );
}
