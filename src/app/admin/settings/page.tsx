import type { Metadata } from "next";
import { AdminSettings, type PlatformSettings } from "@/components/admin/AdminSettings";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { listProviders } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = { title: "Admin Settings & Providers" };

export default async function AdminSettingsPage() {
  await requirePageAdmin("/admin/settings");
  const raw = getSettings();
  const settings: PlatformSettings = {
    siteName: raw.site_name || "Vantel",
    announcement: raw.announcement || "",
    supportEmail: raw.support_email || "",
    referralEnabled: raw.referral_enabled === "1",
    referralRewardMinor: Number.parseInt(raw.referral_reward_minor || "0", 10) || 0,
    maintenanceMode: raw.maintenance_mode === "1",
    maxActiveOrdersPerUser: Number.parseInt(raw.max_active_orders_per_user || "10", 10) || 10,
  };
  const providers = listProviders();

  return (
    <>
      <DashboardHeader
        title="Settings & providers"
        description="Platform-wide settings and fulfilment provider controls. Provider secrets come from server environment variables and are never stored here."
      />
      <AdminSettings settings={settings} providers={providers} />
    </>
  );
}
