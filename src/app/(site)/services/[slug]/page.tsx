import type { Metadata } from "next";
import { ArrowLeft, ShieldAlert, Scale } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/EmptyState";
import { OfferCard } from "@/components/marketplace/OfferCard";
import { Reveal } from "@/components/providers";
import { ServiceIcon } from "@/components/ServiceIcon";
import { getServiceBySlug, listPublicOffers } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return { title: "Service not found" };
  return {
    title: `${service.name} Numbers`,
    description: `Browse virtual number offers for the ${service.name} use-case category. Acceptance by third-party services is not guaranteed.`,
    alternates: { canonical: `/services/${service.slug}` },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();
  const { offers, total } = listPublicOffers({ service: service.slug, availability: "all", limit: 48, sort: "popular" });

  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[22rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <Link href="/services" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> All services
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
          <div>
            <div className="flex items-center gap-4">
              <ServiceIcon name={service.icon} color={service.brand_color} className="size-14 rounded-[16px]" />
              <div>
                <span className="eyebrow">{service.category}</span>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{service.name}</h1>
              </div>
            </div>
            <p className="mt-5 max-w-2xl text-[0.98rem] leading-relaxed text-muted">{service.description}</p>

            <div className="mt-6 grid grid-cols-3 gap-3 max-w-xl">
              <div className="stat-card">
                <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Live offers</p>
                <p className="mt-2 text-lg font-semibold text-ink">{service.live_offers}</p>
              </div>
              <div className="stat-card">
                <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Countries</p>
                <p className="mt-2 text-lg font-semibold text-ink">{service.countries}</p>
              </div>
              <div className="stat-card">
                <p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Starting price</p>
                <p className="mt-2 text-lg font-semibold text-ink">{service.min_price_minor !== null ? formatMoney(service.min_price_minor) : "—"}</p>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldAlert className="size-4 text-warning" aria-hidden="true" /> Restrictions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{service.restrictions || "Use only for lawful purposes and follow the provider's terms."}</p>
            <h2 className="mt-6 flex items-center gap-2 text-sm font-semibold text-ink">
              <Scale className="size-4 text-accent-2" aria-hidden="true" /> Terms and branding
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{service.terms}</p>
          </div>
        </div>

        <div className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Offers in this category</h2>
          <p className="mt-1 text-sm text-muted">{total} offer{total === 1 ? "" : "s"} across all countries, including sold-out listings.</p>
          {offers.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={ShieldAlert}
                title={`No live offers for ${service.name} yet`}
                description="This category is in the catalog, but no connected provider or administrator has recorded verified stock for it. Vantel does not invent listings."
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
    </div>
  );
}
