import type { Metadata } from "next";
import { ArrowLeft, BadgeCheck, Clock3, FileText, Globe2, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfferCard } from "@/components/marketplace/OfferCard";
import { PurchasePanel } from "@/components/marketplace/PurchasePanel";
import { Reveal } from "@/components/providers";
import { ServiceIcon } from "@/components/ServiceIcon";
import { getSession } from "@/lib/auth";
import { getPublicOffer, getRelatedOffers, getServiceBySlug } from "@/lib/catalog";
import { durationLabel, formatMoney, formatNumber, numberTypeLabel } from "@/lib/format";
import { getWalletBalance } from "@/lib/wallet";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const offer = getPublicOffer(id);
  if (!offer) return { title: "Offer not found" };
  return {
    title: `${offer.service_name} number in ${offer.country_name}`,
    description: `${numberTypeLabel(offer.number_type)} number for ${offer.country_name} · ${durationLabel(offer.duration_minutes)} · ${formatMoney(offer.price_minor, offer.currency)}. Review limitations before purchase.`,
    alternates: { canonical: `/offers/${offer.id}` },
  };
}

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = getPublicOffer(id);
  if (!offer) notFound();
  const service = getServiceBySlug(offer.service_slug);
  const related = getRelatedOffers(offer, 3);
  const session = await getSession();
  const balance = session ? getWalletBalance(session.id) : null;

  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-10 lg:py-14">
        <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> Back to marketplace
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`badge ${offer.available_count > 0 ? "badge-success" : "badge-danger"}`}>
                {offer.available_count > 0 ? `${formatNumber(offer.available_count)} available` : "Sold out"}
              </span>
              <span className="badge badge-neutral">{numberTypeLabel(offer.number_type)}</span>
              <span className="badge badge-accent">Verified listing</span>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-[16px] border border-line bg-white/[0.03] text-3xl" aria-hidden="true">
                {offer.country_flag}
              </span>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-[2.35rem] sm:leading-tight">
                  {offer.service_name} number in {offer.country_name}
                </h1>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><Globe2 className="size-3.5" aria-hidden="true" /> {offer.country_name} ({offer.country_code})</span>
                  <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" aria-hidden="true" /> {durationLabel(offer.duration_minutes)}</span>
                </p>
              </div>
            </div>

            <div className="card mt-7 p-5 sm:p-6">
              <div className="flex items-center gap-3.5">
                <ServiceIcon name={offer.service_icon} color={offer.brand_color} />
                <div>
                  <h2 className="text-base font-semibold text-ink">{offer.service_name}</h2>
                  <p className="text-xs text-muted">{service?.category || "Use-case category"} · Fulfilled by {offer.provider_name}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                {service?.description || "Use-case category for virtual numbers. Acceptance by third-party services is not guaranteed."}
              </p>

              <dl className="mt-6 grid gap-x-6 gap-y-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Country</dt>
                  <dd className="mt-1 font-medium text-ink">{offer.country_flag} {offer.country_name}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Service category</dt>
                  <dd className="mt-1 font-medium text-ink">{offer.service_name}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Number category</dt>
                  <dd className="mt-1 font-medium text-ink">{numberTypeLabel(offer.number_type)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Rental duration</dt>
                  <dd className="mt-1 font-medium text-ink">{durationLabel(offer.duration_minutes)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Fulfilment provider</dt>
                  <dd className="mt-1 font-medium text-ink">{offer.provider_name}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.08em] text-muted">Availability</dt>
                  <dd className="mt-1 font-medium text-ink">{offer.available_count > 0 ? `${formatNumber(offer.available_count)} unit${offer.available_count === 1 ? "" : "s"} recorded` : "No verified stock"}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="card p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <ShieldAlert className="size-4 text-warning" aria-hidden="true" /> Usage limitations
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {offer.limitations || "No extra limitation was added by the seller. Provider terms and the third-party service's own rules still apply."}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {service?.restrictions || "Use only for lawful, personal, or authorised business purposes."}
                </p>
              </div>
              <div className="card p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <FileText className="size-4 text-accent-2" aria-hidden="true" /> Terms and branding
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {service?.terms || "Third-party names and marks belong to their owners. Vantel is not affiliated with or endorsed by them."}
                </p>
              </div>
            </div>

            <div className="card mt-5 p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <RotateCcw className="size-4 text-success" aria-hidden="true" /> Refund conditions
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
                <li className="flex gap-2.5"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> If the provider cannot supply the number, the full price returns to your wallet automatically.</li>
                <li className="flex gap-2.5"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> You can cancel while the order is waiting for the provider for a full wallet refund.</li>
                <li className="flex gap-2.5"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> Once a number is active, refunds are reviewed. Approved refunds return to your Vantel wallet.</li>
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Read the full <Link href="/legal/refund-policy" className="text-accent-2 hover:underline">Refund Policy</Link> for details. Acceptance by WhatsApp, Telegram, Google, or any third party is never guaranteed.
              </p>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <PurchasePanel
              offer={{
                id: offer.id,
                price_minor: offer.price_minor,
                currency: offer.currency,
                available_count: offer.available_count,
                country_name: offer.country_name,
                service_name: offer.service_name,
              }}
              balanceMinor={balance}
            />
            <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
              Final price shown before confirmation: {formatMoney(offer.price_minor, offer.currency)}. Vantel adds no separate order fee. Wallet deposits are processed by Stripe when configured.
            </div>
          </aside>
        </div>

        {related.length > 0 ? (
          <section className="mt-16">
            <h2 className="text-xl font-semibold tracking-tight text-ink">Related offers</h2>
            <p className="mt-1 text-sm text-muted">Other verified offers in the same country or service category.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 0.05}>
                  <OfferCard offer={item} />
                </Reveal>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
