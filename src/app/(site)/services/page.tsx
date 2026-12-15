import type { Metadata } from "next";
import { ArrowRight, Info } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/providers";
import { ServiceIcon } from "@/components/ServiceIcon";
import { listServicesWithStats } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = {
  title: "Service Directory",
  description: "Browse use-case categories for virtual numbers, with live country coverage and pricing where verified stock exists.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = listServicesWithStats();
  const liveServices = services.filter((service) => service.live_offers > 0).length;

  return (
    <div className="relative overflow-hidden">
      <div className="orb end-0 top-4 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">Service directory</span>
          <h1 className="section-title mt-5 text-ink">Choose a use-case category</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            Service names help you find a suitable number. They are not a claim of partnership, and they are not a guarantee that the service will accept a number. Acceptance depends on the provider and the third-party service&apos;s rules.
          </p>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-[14px] border border-accent/20 bg-accent/[0.06] p-4 text-xs leading-relaxed text-[#b9c1d8]">
          <Info className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
          <p>
            {liveServices > 0
              ? `${liveServices} of ${services.length} categories currently have at least one live offer.`
              : `None of the ${services.length} categories currently has a live offer. Categories below are catalog entries, not availability claims.`} All third-party names and marks belong to their owners. Vantel is not affiliated with or endorsed by them.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => (
            <Reveal key={service.slug} delay={Math.min(index, 8) * 0.035}>
              <Link href={`/services/${service.slug}`} className="card card-hover group flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <ServiceIcon name={service.icon} color={service.brand_color} />
                    <div>
                      <h2 className="text-base font-semibold text-ink">{service.name}</h2>
                      <p className="mt-0.5 text-xs text-muted">{service.category}</p>
                    </div>
                  </div>
                  <span className={`badge ${service.live_offers > 0 ? "badge-success" : "badge-neutral"}`}>
                    {service.live_offers > 0 ? `${service.live_offers} live` : "Catalog only"}
                  </span>
                </div>
                <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{service.description}</p>
                <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <div>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-muted">Verified coverage</p>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {service.live_offers > 0
                        ? `${service.countries} countr${service.countries === 1 ? "y" : "ies"} · from ${formatMoney(service.min_price_minor || 0)}`
                        : "No live offers yet"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] transition group-hover:text-accent-2">
                    Details <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}
