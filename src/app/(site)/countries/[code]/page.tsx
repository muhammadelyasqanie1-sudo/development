import type { Metadata } from "next";
import { ArrowLeft, Globe2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/EmptyState";
import { OfferCard } from "@/components/marketplace/OfferCard";
import { Reveal } from "@/components/providers";
import { getCountryByCode, listPublicOffers } from "@/lib/catalog";
import { formatMoney, formatNumber } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const country = getCountryByCode(code);
  if (!country) return { title: "Country not found" };
  return {
    title: `${country.name} Virtual Numbers`,
    description: `Browse verified virtual number offers for ${country.name}. Live availability and prices are shown only when confirmed.`,
    alternates: { canonical: `/countries/${country.code}` },
  };
}

export default async function CountryPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const country = getCountryByCode(code);
  if (!country) notFound();
  const { offers, total } = listPublicOffers({ country: country.code, availability: "all", limit: 48, sort: "popular" });
  const services = new Set(offers.map((offer) => offer.service_slug));

  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[22rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <Link href="/countries" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> All countries
        </Link>

        <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-4">
              <span className="text-5xl" aria-hidden="true">{country.flag}</span>
              <div>
                <span className="eyebrow">Country details</span>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{country.name}</h1>
              </div>
            </div>
            <p className="mt-5 text-[0.98rem] leading-relaxed text-muted">{country.description}</p>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:min-w-[360px]">
            <div className="stat-card">
              <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Dial code</p>
              <p className="mt-2 text-lg font-semibold text-ink">{country.dial_code}</p>
            </div>
            <div className="stat-card">
              <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Live offers</p>
              <p className="mt-2 text-lg font-semibold text-ink">{formatNumber(country.live_offers)}</p>
            </div>
            <div className="stat-card">
              <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Starting price</p>
              <p className="mt-2 text-lg font-semibold text-ink">{country.min_price_minor !== null ? formatMoney(country.min_price_minor) : "—"}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 rounded-[16px] border border-line bg-white/[0.02] p-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5">
            <Globe2 className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
            <span>
              {country.region} · {services.size} service categor{services.size === 1 ? "y" : "ies"} with offers. {country.live_offers > 0 ? "Live stock is available now." : "No verified live stock is recorded for this country yet."}
            </span>
          </p>
          <Link href={`/marketplace?country=${country.code}`} className="btn btn-secondary btn-sm shrink-0">Filter marketplace</Link>
        </div>

        <div className="mt-10 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink">Offers for {country.name}</h2>
            <p className="mt-1 text-sm text-muted">{total} offer{total === 1 ? "" : "s"} in this country, including sold-out listings.</p>
          </div>
        </div>

        {offers.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={Globe2}
              title="No offers are listed for this country yet"
              description="This country is in the catalog, but no connected provider or administrator has recorded verified stock. No placeholder offer is shown."
              action={<Link href="/marketplace" className="btn btn-primary btn-sm">Browse all live offers</Link>}
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {offers.map((offer, index) => (
              <Reveal key={offer.id} delay={Math.min(index, 5) * 0.04}>
                <OfferCard offer={offer} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
