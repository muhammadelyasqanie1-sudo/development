import type { Metadata } from "next";
import { OffersManager } from "@/components/admin/OffersManager";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { listAdminCountries, listAdminOffers, listAdminServices, listProviders } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin Offers & Stock" };

export default async function AdminInventoryPage() {
  await requirePageAdmin("/admin/inventory");
  const offers = listAdminOffers();
  const countries = listAdminCountries().map((country) => ({ code: country.code, name: country.name, flag: country.flag }));
  const services = listAdminServices().map((service) => ({ slug: service.slug, name: service.name }));
  const providers = listProviders().map((provider) => ({ id: provider.id, name: provider.name, enabled: provider.enabled }));

  return (
    <>
      <DashboardHeader
        title="Offers & stock"
        description="Create offers and update price, verified stock, visibility, duration, and limitations. Public availability is derived from these records, never from placeholders."
      />
      <OffersManager offers={offers} countries={countries} services={services} providers={providers} />
    </>
  );
}
