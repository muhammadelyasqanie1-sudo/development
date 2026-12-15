import type { MetadataRoute } from "next";
import { listCountriesWithStats, listPublicOffers, listServicesWithStats } from "@/lib/catalog";
import { appUrl } from "@/lib/email";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/marketplace`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/countries`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/legal/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/acceptable-use-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const countryEntries: MetadataRoute.Sitemap = listCountriesWithStats().map((country) => ({
    url: `${base}/countries/${country.code}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const serviceEntries: MetadataRoute.Sitemap = listServicesWithStats().map((service) => ({
    url: `${base}/services/${service.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const offerEntries: MetadataRoute.Sitemap = listPublicOffers({ limit: 48, availability: "all" }).offers.map((offer) => ({
    url: `${base}/offers/${offer.id}`,
    lastModified: new Date(offer.updated_at),
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticEntries, ...countryEntries, ...serviceEntries, ...offerEntries];
}
