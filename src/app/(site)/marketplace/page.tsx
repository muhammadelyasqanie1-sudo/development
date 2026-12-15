import type { Metadata } from "next";
import { Filter, SearchX, X } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { OfferCard } from "@/components/marketplace/OfferCard";
import { Reveal } from "@/components/providers";
import { getCookieLocale } from "@/lib/auth";
import { dictionary, type Locale } from "@/lib/i18n";
import {
  getPublicStats,
  listCountriesWithStats,
  listPublicOffers,
  listServicesWithStats,
} from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Buy Virtual Numbers",
  description: "Browse verified virtual number offers by country, service, type, availability, and price.",
  alternates: { canonical: "/marketplace" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

const PRICE_OPTIONS = [
  { label: "Any", value: "" },
  { label: "$5", value: "500" },
  { label: "$10", value: "1000" },
  { label: "$25", value: "2500" },
  { label: "$50", value: "5000" },
  { label: "$100", value: "10000" },
];

export default async function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const locale = (await getCookieLocale()) as Locale;
  const dict = (dictionary as unknown as Record<string, Record<string, Record<string, string>>>)[locale] ?? (dictionary as unknown as Record<string, Record<string, Record<string, string>>>).en;
  const m = (key: string) => dict?.marketplace?.[key] ?? (dictionary as unknown as Record<string, Record<string, Record<string, string>>>).en.marketplace[key] ?? key;
  const country = first(params.country).toUpperCase().slice(0, 2);
  const service = first(params.service).slice(0, 60);
  const type = first(params.type);
  const availability = first(params.availability) === "all" ? "all" : "available";
  const maxPriceRaw = Number.parseInt(first(params.maxPrice), 10);
  const minPriceRaw = Number.parseInt(first(params.minPrice), 10);
  const sort = ["price_asc", "price_desc", "popular", "newest"].includes(first(params.sort)) ? first(params.sort) : "popular";
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  const limit = 12;

  const { offers, total } = listPublicOffers({
    country: country.length === 2 ? country : undefined,
    service: service || undefined,
    type: type || undefined,
    availability,
    minPrice: Number.isFinite(minPriceRaw) && minPriceRaw > 0 ? minPriceRaw : undefined,
    maxPrice: Number.isFinite(maxPriceRaw) && maxPriceRaw > 0 ? maxPriceRaw : undefined,
    sort,
    limit,
    offset: (page - 1) * limit,
  });
  const stats = getPublicStats();
  const countries = listCountriesWithStats();
  const services = listServicesWithStats();
  const totalPages = Math.max(1, Math.ceil(total / limit));

  function pageHref(nextPage: number) {
    const next = new URLSearchParams();
    if (country.length === 2) next.set("country", country);
    if (service) next.set("service", service);
    if (type) next.set("type", type);
    if (availability === "all") next.set("availability", "all");
    if (Number.isFinite(maxPriceRaw) && maxPriceRaw > 0) next.set("maxPrice", String(maxPriceRaw));
    if (Number.isFinite(minPriceRaw) && minPriceRaw > 0) next.set("minPrice", String(minPriceRaw));
    if (sort !== "popular") next.set("sort", sort);
    if (nextPage > 1) next.set("page", String(nextPage));
    const qs = next.toString();
    return `/marketplace${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-32 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">{m("eyebrow")}</span>
          <h1 className="section-title mt-5 text-ink">{m("title")}</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
{m("subtitle")}
          </p>
        </div>

        <form action="/marketplace" method="get" className="card mt-8 p-5" aria-label="Filter marketplace offers">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-2">
            <Filter className="size-3.5" aria-hidden="true" /> {m("filters")}
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label htmlFor="f-country" className="label">{m("country")}</label>
              <select id="f-country" name="country" defaultValue={country.length === 2 ? country : ""} className="select">
                <option value="">{m("allCountries")}</option>
                {countries.map((item) => (
                  <option key={item.code} value={item.code}>{item.flag} {item.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-service" className="label">{m("service")}</label>
              <select id="f-service" name="service" defaultValue={service} className="select">
                <option value="">{m("allServices")}</option>
                {services.map((item) => (
                  <option key={item.slug} value={item.slug}>{item.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-type" className="label">{m("numberType")}</label>
              <select id="f-type" name="type" defaultValue={type} className="select">
                <option value="">{m("anyType")}</option>
                <option value="temporary">{m("temporary")}</option>
                <option value="rental">{m("rental")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="f-availability" className="label">{m("availability")}</label>
              <select id="f-availability" name="availability" defaultValue={availability} className="select">
                <option value="available">{m("availableNow")}</option>
                <option value="all">{m("includeSoldOut")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="f-min" className="label">{m("minPrice")}</label>
              <select id="f-min" name="minPrice" defaultValue={Number.isFinite(minPriceRaw) && minPriceRaw > 0 ? String(minPriceRaw) : ""} className="select">
                {PRICE_OPTIONS.map((option) => (
                  <option key={`min-${option.value}`} value={option.value}>{option.value ? `${option.label} ${m("andAbove")}` : m("noMinimum")}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-max" className="label">{m("maxPrice")}</label>
              <select id="f-max" name="maxPrice" defaultValue={Number.isFinite(maxPriceRaw) && maxPriceRaw > 0 ? String(maxPriceRaw) : ""} className="select">
                {PRICE_OPTIONS.map((option) => (
                  <option key={`max-${option.value}`} value={option.value}>{option.value ? `${m("upTo")} ${option.label}` : m("noMaximum")}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-sort" className="label">{m("sortBy")}</label>
              <select id="f-sort" name="sort" defaultValue={sort} className="select">
                <option value="popular">{m("sortPopularity")}</option>
                <option value="price_asc">{m("sortPriceAsc")}</option>
                <option value="price_desc">{m("sortPriceDesc")}</option>
                <option value="newest">{m("sortNewest")}</option>
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button type="submit" className="btn btn-primary flex-1">{m("applyFilters")}</button>
              <Link href="/marketplace" className="btn btn-secondary btn-icon" aria-label={m("clearFilters")}>
                <X className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </form>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted" role="status">
            <span className="font-semibold text-ink">{total}</span> {total === 1 ? m("offerFound") : m("offersFound")}
            {country.length === 2 ? ` in ${country}` : ""}
          </p>
          <p className="text-xs text-muted">{stats.liveOffers} {stats.liveOffers === 1 ? m("liveOfferAcross") : m("liveOffersAcross")}</p>
        </div>

        {offers.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={SearchX}
              title={stats.liveOffers === 0 ? m("noInventoryTitle") : m("noMatchTitle")}
              description={
                stats.liveOffers === 0
                  ? m("noInventoryDesc")
                  : m("noMatchDesc")
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/marketplace" className="btn btn-primary btn-sm">{m("clearFilters")}</Link>
                  <Link href="/countries" className="btn btn-secondary btn-sm">{m("browseCountries")}</Link>
                </div>
              }
            />
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {offers.map((offer, index) => (
                <Reveal key={offer.id} delay={Math.min(index, 5) * 0.04}>
                  <OfferCard offer={offer} />
                </Reveal>
              ))}
            </div>

            {totalPages > 1 ? (
              <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Marketplace pagination">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className="btn btn-secondary btn-sm">{m("previous")}</Link>
                ) : (
                  <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">{m("previous")}</span>
                )}
                <span className="px-3 text-sm text-muted">{m("page")} {page} {m("of")} {totalPages}</span>
                {page < totalPages ? (
                  <Link href={pageHref(page + 1)} className="btn btn-secondary btn-sm">{m("next")}</Link>
                ) : (
                  <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">{m("next")}</span>
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
