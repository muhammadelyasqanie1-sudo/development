import type { Metadata } from "next";
import { CatalogManager } from "@/components/admin/CatalogManager";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { listAdminCountries, listAdminServices } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin Catalog" };

export default async function AdminCatalogPage() {
  await requirePageAdmin("/admin/catalog");
  const countries = listAdminCountries();
  const services = listAdminServices();

  return (
    <>
      <DashboardHeader
        title="Countries & services"
        description="Manage the catalog that customers browse. Add or update countries and use-case categories, and control whether each is active."
      />
      <CatalogManager countries={countries} services={services} />
    </>
  );
}
