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
        </form>
      </section>
    </div>
  );
}
