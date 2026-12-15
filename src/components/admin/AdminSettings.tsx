"use client";

import { Activity, Save, Server, Settings, ToggleLeft, ToggleRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/client-api";
import { formatDate, parseAmountToMinor } from "@/lib/format";
import type { AdminProviderRow } from "@/lib/admin-data";

export type PlatformSettings = {
  siteName: string;
  announcement: string;
  supportEmail: string;
  referralEnabled: boolean;
  referralRewardMinor: number;
  maintenanceMode: boolean;
  maxActiveOrdersPerUser: number;
};

export function AdminSettings({ settings, providers }: { settings: PlatformSettings; providers: AdminProviderRow[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [siteName, setSiteName] = useState(settings.siteName);
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [referralEnabled, setReferralEnabled] = useState(settings.referralEnabled);
  const [reward, setReward] = useState((settings.referralRewardMinor / 100).toFixed(2));
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [maxActive, setMaxActive] = useState(String(settings.maxActiveOrdersPerUser));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmMaintenance, setConfirmMaintenance] = useState(false);
  const [providerBusy, setProviderBusy] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (siteName.trim().length < 1 || siteName.trim().length > 60) return setError("Site name must be 1 to 60 characters.");
    if (announcement.length > 500) return setError("Announcement must be 500 characters or less.");
    if (supportEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) return setError("Enter a valid support email address or leave it empty.");
    const rewardMinor = parseAmountToMinor(reward);
    if (rewardMinor === null || rewardMinor > 999_999) return setError("Referral reward must be between $0.00 and $9,999.99.");
    const maxActiveNum = Number.parseInt(maxActive, 10);
    if (!Number.isFinite(maxActiveNum) || maxActiveNum < 1 || maxActiveNum > 999) return setError("Maximum active orders per user must be between 1 and 999.");
    if (maintenanceMode && !settings.maintenanceMode && !confirmMaintenance) {
      setConfirmMaintenance(true);
      return;
    }
    setSaving(true);
    const result = await apiRequest<{ ok: boolean }>("/api/admin/settings", {
      method: "PATCH",
      body: {
        site_name: siteName.trim(),
        announcement: announcement.trim(),
        support_email: supportEmail.trim(),
        referral_enabled: referralEnabled ? "1" : "0",
        referral_reward_minor: String(rewardMinor),
        maintenance_mode: maintenanceMode ? "1" : "0",
        max_active_orders_per_user: String(maxActiveNum),
      },
      csrfToken,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setConfirmMaintenance(false);
    toast("Platform settings saved.", "success");
    router.refresh();
  }

  async function toggleProvider(provider: AdminProviderRow) {
    setProviderBusy(`${provider.id}:toggle`);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/providers/${provider.id}`, {
      method: "POST",
      body: { enabled: Number(provider.enabled) !== 1 },
      csrfToken,
    });
    setProviderBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    toast(Number(provider.enabled) === 1 ? `${provider.name} disabled. Its offers are hidden from customers.` : `${provider.name} enabled.`, "success");
    router.refresh();
  }

  async function checkHealth(provider: AdminProviderRow) {
    setProviderBusy(`${provider.id}:health`);
    const result = await apiRequest<{ ok: boolean; provider?: { health_status?: string } }>(`/api/admin/providers/${provider.id}`, {
      method: "POST",
      body: { action: "health" },
      csrfToken,
    });
    setProviderBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    toast(`Health check finished: ${result.data.provider?.health_status || "unknown"}.`, "info");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Settings className="size-4 text-accent-2" aria-hidden="true" /> Platform settings</h2>
        <form onSubmit={save} className="mt-4 space-y-4" noValidate>
          {error ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{error}</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-site-name" className="label">Site name</label>
              <input id="set-site-name" value={siteName} onChange={(event) => setSiteName(event.target.value)} className="input" maxLength={60} required />
            </div>
            <div>
              <label htmlFor="set-support-email" className="label">Public support email <span className="font-normal text-muted">(optional)</span></label>
              <input id="set-support-email" type="email" value={supportEmail} onChange={(event) => setSupportEmail(event.target.value)} className="input" maxLength={254} placeholder="support@example.com" />
              <p className="mt-1.5 text-xs text-muted">Shown on the contact page when set. Leave empty to show the support centre only.</p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="set-announcement" className="label">Announcement bar</label>
              <textarea id="set-announcement" value={announcement} onChange={(event) => setAnnouncement(event.target.value)} rows={2} maxLength={500} className="textarea" placeholder="Short message shown at the top of the site. Leave empty to hide the bar." />
              <p className="mt-1.5 text-xs text-muted">Be honest here. Do not announce stock or features that are not live.</p>
            </div>
            <div>
              <label htmlFor="set-reward" className="label">Referral reward (USD per qualified referral)</label>
              <input id="set-reward" inputMode="decimal" value={reward} onChange={(event) => setReward(event.target.value.replace(/[^\d.]/g, "").slice(0, 9))} className="input" placeholder="1.00" />
              <p className="mt-1.5 text-xs text-muted">Credited to the referrer wallet after the referred customer&apos;s first paid activation.</p>
            </div>
            <div>
              <label htmlFor="set-max-active" className="label">Max open orders per customer</label>
              <input id="set-max-active" inputMode="numeric" value={maxActive} onChange={(event) => setMaxActive(event.target.value.replace(/\D/g, "").slice(0, 3))} className="input" placeholder="10" />
              <p className="mt-1.5 text-xs text-muted">Counts processing, waiting for provider, active, and refund-pending orders.</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3.5">
              <input type="checkbox" checked={referralEnabled} onChange={(event) => setReferralEnabled(event.target.checked)} className="mt-0.5 size-4 accent-[#6558F5]" />
              <span>
                <span className="block text-sm font-medium text-ink">Referral program enabled</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">When off, new referrals stay pending and no reward is credited.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-line bg-white/[0.02] p-3.5">
              <input type="checkbox" checked={maintenanceMode} onChange={(event) => { setMaintenanceMode(event.target.checked); setConfirmMaintenance(false); }} className="mt-0.5 size-4 accent-[#6558F5]" />
              <span>
                <span className="block text-sm font-medium text-ink">Maintenance mode</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">Blocks account and order actions by non-admins with a clear maintenance message. Public pages still render, and admins can keep working.</span>
              </span>
            </label>
          </div>
          {confirmMaintenance ? (
            <div className="rounded-[12px] border border-warning/25 bg-warning/[0.07] p-3.5">
              <p className="text-xs leading-relaxed text-[#ffe1a8]">
                Turning on maintenance mode will stop customers and support staff from signing in to admin actions, buying, cancelling, or opening tickets. Existing sessions stay signed in but actions return a maintenance message. Confirm to continue.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">{saving ? <Spinner /> : <Save className="size-3.5" aria-hidden="true" />} Yes, save with maintenance mode on</button>
                <button type="button" onClick={() => { setConfirmMaintenance(false); setMaintenanceMode(settings.maintenanceMode); }} disabled={saving} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <Spinner /> : <Save className="size-4" aria-hidden="true" />} {saving ? "Saving settings…" : "Save platform settings"}
            </button>
          )}
        </form>
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold tracking-tight text-ink"><Server className="size-4 text-accent-2" aria-hidden="true" /> Fulfilment providers</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {providers.map((provider) => {
            const enabled = Number(provider.enabled) === 1;
            const isManual = provider.adapter === "manual";
            return (
              <article key={provider.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-ink">{provider.name}</h3>
                    <p className="mt-0.5 font-mono text-xs text-muted">id: {provider.id} · adapter: {provider.adapter}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className={`badge ${enabled ? "badge-success" : "badge-neutral"}`}>{enabled ? "Enabled" : "Disabled"}</span>
                    <StatusBadge status={provider.health_status} />
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {isManual
                    ? "Manual fulfilment: customers pay, the order waits for provider, and staff assign a verified number from the order page. No external credentials are needed."
                    : "Twilio adapter: requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in the server environment. When credentials are missing, orders fail safely and the wallet is refunded automatically."}
                </p>
                <div className="mt-4 rounded-[12px] border border-line bg-white/[0.025] p-3.5 text-xs leading-relaxed text-muted">
                  <p>Last health check: {provider.last_checked_at ? formatDate(provider.last_checked_at, true) : "Never"}</p>
                  {provider.last_error ? <p className="mt-1.5 text-[#ffb2aa]">Last error: {provider.last_error}</p> : <p className="mt-1.5">No error recorded.</p>}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void toggleProvider(provider)} disabled={providerBusy !== null} className="btn btn-secondary btn-sm">
                    {providerBusy === `${provider.id}:toggle` ? <Spinner /> : enabled ? <ToggleRight className="size-4 text-success" aria-hidden="true" /> : <ToggleLeft className="size-4" aria-hidden="true" />}
                    {enabled ? "Disable provider" : "Enable provider"}
                  </button>
                  <button type="button" onClick={() => void checkHealth(provider)} disabled={providerBusy !== null} className="btn btn-secondary btn-sm">
                    {providerBusy === `${provider.id}:health` ? <Spinner /> : <Activity className="size-3.5" aria-hidden="true" />} Check health
                  </button>
                </div>
                <p className="mt-3 text-[0.7rem] leading-relaxed text-muted">
                  Disabling a provider hides all of its offers from the public marketplace immediately. Existing active orders keep their numbers until expiry.
                </p>
              </article>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Provider credentials are read from server environment variables only. They are never stored in the database, shown here, or sent to the browser.
        </p>
      </section>
    </div>
  );
}
