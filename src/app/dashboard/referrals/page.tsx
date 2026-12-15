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
      <DashboardHeader
        title="Referrals"
        description="Share your code with new customers. Rewards are credited to your wallet only after a referred customer completes their first paid activation."
      />

      {!settings.referralEnabled ? (
        <div className="mb-6 rounded-[16px] border border-warning/25 bg-warning/[0.08] p-4 text-sm leading-relaxed text-[#ffe1a8]">
          The referral program is currently disabled by an administrator. New signups can still use your code, but no reward is credited while the program is off.
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
        <section className="card-premium relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -end-10 -top-16 size-56 rounded-full bg-accent-2/15 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <span className="eyebrow">Your referral code</span>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="rounded-[14px] border border-accent/30 bg-[#080b14]/70 px-5 py-3 font-mono text-2xl font-semibold tracking-[0.18em] text-ink">{session.referralCode}</p>
              <CopyButton value={session.referralCode} label="Copy code" />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Invite link</p>
            <div className="mt-2 flex flex-col gap-2 rounded-[12px] border border-line bg-white/[0.025] p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="break-all font-mono text-xs text-[#c3cbe0]">{link}</p>
              <CopyButton value={link} label="Copy link" />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Or share code <span className="font-mono text-[#c3cbe0]">{session.referralCode}</span> — new customers can enter it in the referral field when they register.
            </p>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1">
          <div className="card flex items-center justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Customers invited</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{referrals.length}</p>
            </div>
            <Users className="size-5 text-accent-2" aria-hidden="true" />
          </div>
          <div className="card flex items-center justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Qualified referrals</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{qualified}</p>
            </div>
            <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
          </div>
          <div className="card flex items-center justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total earned</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(earned)}</p>
            </div>
            <Gift className="size-5 text-warning" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="mt-6 card p-5">
        <h2 className="text-base font-semibold text-ink">How the reward works</h2>
        <ul className="mt-3 grid gap-2.5 text-sm leading-relaxed text-muted sm:grid-cols-2">
          <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> The reward is {formatMoney(settings.referralRewardMinor)} per qualified referral, credited to your wallet.</li>
          <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> A referral qualifies after the new customer&apos;s first paid order is activated by a provider.</li>
          <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> One referral per new account. You cannot refer yourself or an account you control.</li>
          <li className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> Rewards are paid from Vantel&apos;s own funds. They never reduce the referred customer&apos;s balance.</li>
        </ul>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight text-ink">Your referrals</h2>
        {referrals.length === 0 ? (
          <div className="card mt-3 p-8 text-center">
            <p className="text-sm font-medium text-[#c3cbe0]">You have not referred anyone yet</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">Share your invite link. When a new customer registers with it and completes a first paid activation, the referral appears here and the reward is credited automatically.</p>
          </div>
        ) : (
          <div className="card mt-3 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">Customer</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Joined</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Reward</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.map((referral) => (
                    <tr key={referral.id} className="border-b border-line/70 last:border-0">
                      <td className="px-5 py-4 font-medium text-ink">{referral.referred_name}</td>
                      <td className="px-5 py-4 text-xs text-muted">{formatDate(referral.created_at)}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={referral.status} />
                        {referral.rewarded_at ? <p className="mt-1 text-xs text-muted">{formatDate(referral.rewarded_at)}</p> : null}
                      </td>
                      <td className="px-5 py-4 text-end font-semibold text-ink">{referral.status === "rewarded" ? formatMoney(referral.reward_minor) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
