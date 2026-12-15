import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { HomeSections } from "@/components/home/HomeSections";
import {
  getPublicStats,
  listApprovedTestimonials,
  listCountriesWithStats,
  listPublicOffers,
  listPublishedFaqs,
  listServicesWithStats,
} from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Your Global Virtual Number Marketplace",
  description:
    "Access legitimate virtual number services through a simple, secure, and transparent platform. Browse verified offers, fund a wallet, and track every order.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const stats = getPublicStats();
  const countries = listCountriesWithStats();
  const services = listServicesWithStats();
  const popularCountries = [...countries]
    .sort((a, b) => b.live_offers - a.live_offers || a.sort_order - b.sort_order)
    .slice(0, 6);
  const popularServices = [...services].sort((a, b) => b.live_offers - a.live_offers || b.popularity - a.popularity).slice(0, 8);
  const offers = listPublicOffers({ limit: 4, sort: "popular" }).offers;
  const faqs = listPublishedFaqs();
  const testimonials = listApprovedTestimonials();
  const flags = ["US", "GB", "AE", "DE"]
    .map((code) => countries.find((country) => country.code === code))
    .filter((country): country is NonNullable<typeof country> => Boolean(country))
    .map((country) => ({ code: country.code, flag: country.flag, name: country.name }));

  return (
    <>
      <Hero stats={stats} flags={flags} />
      <HomeSections
        stats={stats}
        countries={countries}
        popularCountries={popularCountries}
        services={services}
        popularServices={popularServices}
        offers={offers}
        faqs={faqs}
        testimonials={testimonials}
      />
    </>
  );
}
