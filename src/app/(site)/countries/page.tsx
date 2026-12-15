import type { Metadata } from "next";
import { ArrowRight, Globe2, SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Reveal } from "@/components/providers";
import { getPublicStats, listCountriesWithStats } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = {
  title: "Country Directory",
  description: "Browse countries in the Vantel catalog, with verified live offers and starting prices where available.",
  alternates: { canonical: "/countries" },
};

export default async function CountriesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const query = ((await searchParams).q || "").trim().slice(0, 60);
  const allCountries = listCountriesWithStats();
  const countries = query
    ? allCountries.filter((country) => `${country.name} ${country.code} ${country.region}`.toLowerCase().includes(query.toLowerCase()))
    : allCountries;
  const stats = getPublicStats();

  return (
    <div className="relative overflow-hidden">
      <div className="orb end-0 top-0 size-[22rem] bg-accent-2/15" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">Country directory</span>
          <h1 className="section-title mt-5 text-ink">Find numbers by country</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            {allCountries.length} countries are in the active catalog. A flag and country name do not mean stock exists: live offers and starting prices appear only when a connected provider confirms them.
          </p>
        </div>

        <form action="/countries" method="get" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row" role="search">
          <label htmlFor="country-search" className="sr-only">Search countries</label>
          <input id="country-search" name="q" defaultValue={query} className="input" placeholder="Search by country, code, or region…" maxLength={60} />
          <button type="submit" className="btn btn-primary sm:px-6">Search</button>
        </form>
        <p className="mt-3 text-xs text-muted">
          {stats.liveOffers > 0
            ? `${stats.liveOffers} live offer${stats.liveOffers === 1 ? "" : "s"} currently available across the catalog.`
            : "No live offers are currently available. Countries below are catalog entries, not availability claims."}
        </p>

        {countries.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={SearchX}
              title="No countries match your search"
              description="Try a shorter name, a two-letter code, or a region such as Europe or Asia."
              action={<Link href="/countries" className="btn btn-primary btn-sm">Show all countries</Link>}
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {countries.map((country, index) => (
              <Reveal key={country.code} delay={Math.min(index, 8) * 0.035}>
                <Link href={`/countries/${country.code}`} className="card card-hover group flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <span className="text-3xl" aria-hidden="true">{country.flag}</span>
                      <div>
                        <h2 className="text-base font-semibold text-ink">{country.name}</h2>
                        <p className="mt-0.5 text-xs text-muted">{country.region} · {country.dial_code}</p>
                      </div>
                    </div>
                    <span className={`badge ${country.live_offers > 0 ? "badge-success" : "badge-neutral"}`}>
                      {country.live_offers > 0 ? `${country.live_offers} live` : "No live offers"}
                    </span>
                  </div>
                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-muted">{country.description}</p>
                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                    <div>
                      <p className="text-[0.68rem] uppercase tracking-[0.1em] text-muted">Starting price</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {country.min_price_minor !== null ? `From ${formatMoney(country.min_price_minor)}` : "Not listed"}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] transition group-hover:text-accent-2">
                      View country <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}

        <div className="mt-10 flex items-start gap-3 rounded-[14px] border border-line bg-white/[0.02] p-4 text-xs leading-relaxed text-muted">
          <Globe2 className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
          New regions are added when a provider can legally supply them. If your country is not in the catalog, contact support and tell us what you need.
        </div>
      </div>
    </div>
  );
}
