import type { Metadata } from "next";
import { Filter, SearchX, X } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { OfferCard } from "@/components/marketplace/OfferCard";
import { Reveal } from "@/components/providers";
import { getCookieLocale } from "@/lib/auth";
import { dictionary, type Locale } from "@/lib/i18n";
import { getPublicStats, listCountriesWithStats, listPublicOffers, listServicesWithStats } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Buy Virtual Numbers",
  description: "Browse verified virtual number offers by country, service, type, availability, and price.",
  alternates: { canonical: "/marketplace" },
};

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const locale = (await getCookieLocale()) as Locale;
  const dict = (dictionary as any)[locale] ?? (dictionary as any).en;
  const m = (key: string) => dict?.marketplace?.[key] ?? (dictionary as any).en.marketplace[key] ?? key;
  return <div className="container-page py-12">Marketplace</div>;
}
