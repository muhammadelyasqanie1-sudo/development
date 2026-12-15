import { ArrowRight, Clock3, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { PublicOffer } from "@/lib/catalog";
import { durationLabel, formatMoney, numberTypeLabel } from "@/lib/format";

export function OfferCard({ offer }: { offer: PublicOffer }) {
  const available = offer.available_count > 0;
  return (
    <article className="card card-hover flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-line bg-white/[0.03] text-xl" aria-hidden="true">{offer.country_flag}</span>
          <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{offer.country_name}</p><p className="text-xs text-muted">{offer.country_code}</p></div>
        </div>
        <span className={`badge ${available ? "badge-success" : "badge-danger"}`}>{available ? `${offer.available_count} available` : "Sold out"}</span>
      </div>
      <div className="mt-5 flex items-center gap-3"><ServiceIcon name={offer.service_icon} color={offer.brand_color} /><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{offer.service_name}</p><p className="text-xs text-muted">Use-case category</p></div></div>
      <div className="mt-4 flex flex-wrap gap-2"><span className="badge badge-neutral">{numberTypeLabel(offer.number_type)}</span><span className="badge badge-neutral"><Clock3 className="size-3" aria-hidden="true" /> {durationLabel(offer.duration_minutes)}</span><span className="badge badge-neutral"><ShieldCheck className="size-3" aria-hidden="true" /> {offer.provider_name}</span></div>
      {offer.limitations ? <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-muted">{offer.limitations}</p> : null}
      <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4"><div><p className="text-[0.68rem] uppercase tracking-[0.1em] text-muted">Price</p><p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">{formatMoney(offer.price_minor, offer.currency)}</p></div><Link href={`/offers/${offer.id}`} className="btn btn-secondary btn-sm" aria-label={`View ${offer.service_name} number in ${offer.country_name}`}>View details <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" /></Link></div>
    </article>
  );
}
