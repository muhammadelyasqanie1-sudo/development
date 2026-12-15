"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { CountryWithStats, ServiceWithStats } from "@/lib/catalog";

const MAX_PRICES = [{ label: "Any price", value: "" }, { label: "Up to $5", value: "500" }, { label: "Up to $10", value: "1000" }, { label: "Up to $25", value: "2500" }, { label: "Up to $50", value: "5000" }];

export function SearchPanel({ countries, services }: { countries: CountryWithStats[]; services: ServiceWithStats[] }) {
  const router = useRouter();
  const [country, setCountry] = useState("");
  const [service, setService] = useState("");
  const [type, setType] = useState("");
  const [availability, setAvailability] = useState("available");
  const [maxPrice, setMaxPrice] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (country) params.set("country", country);
    if (service) params.set("service", service);
    if (type) params.set("type", type);
    if (availability) params.set("availability", availability);
    if (maxPrice) params.set("maxPrice", maxPrice);
    const query = params.toString();
    router.push(`/marketplace${query ? `?${query}` : ""}`);
  }

  return (
    <form onSubmit={submit} className="card-premium relative overflow-hidden p-5 sm:p-7" aria-label="Search numbers">
      <div className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 size-52 rounded-full bg-accent-2/10 blur-3xl" aria-hidden="true" />
      <div className="relative mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-2"><SlidersHorizontal className="size-3.5" aria-hidden="true" /> Number search</p><h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">Find a verified offer</h2></div>
        <p className="max-w-sm text-xs leading-relaxed text-muted">Filters search only live offers. If nothing matches, the marketplace will tell you clearly.</p>
      </div>
      <div className="relative grid gap-4 md:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_1fr_1fr_1fr_auto]">
        <div><label htmlFor="search-country" className="label">Country</label><select id="search-country" className="select" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">All countries</option>{countries.map((item) => (<option key={item.code} value={item.code}>{item.flag} {item.name}</option>))}</select></div>
        <div><label htmlFor="search-service" className="label">Service</label><select id="search-service" className="select" value={service} onChange={(e) => setService(e.target.value)}><option value="">All services</option>{services.map((item) => (<option key={item.slug} value={item.slug}>{item.name}</option>))}</select></div>
        <div><label htmlFor="search-type" className="label">Number type</label><select id="search-type" className="select" value={type} onChange={(e) => setType(e.target.value)}><option value="">Any type</option><option value="temporary">Temporary</option><option value="rental">Rental</option></select></div>
        <div><label htmlFor="search-availability" className="label">Availability</label><select id="search-availability" className="select" value={availability} onChange={(e) => setAvailability(e.target.value)}><option value="available">Available now</option><option value="all">Include sold out</option></select></div>
        <div><label htmlFor="search-price" className="label">Max price</label><select id="search-price" className="select" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>{MAX_PRICES.map((item) => (<option key={item.value} value={item.value}>{item.label}</option>))}</select></div>
        <div className="flex items-end"><button type="submit" className="btn btn-primary w-full xl:w-auto"><Search className="size-4" aria-hidden="true" /> Search</button></div>
      </div>
    </form>
  );
}
