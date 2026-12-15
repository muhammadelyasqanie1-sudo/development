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
  return { title: `${offer.service_name} number in ${offer.country_name}`, description: "Review limitations before purchase.", alternates: { canonical: `/offers/${offer.id}` } };
}

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offer = getPublicOffer(id);
  if (!offer) notFound();
  return <div className="container-page py-12">Offer</div>;
}
