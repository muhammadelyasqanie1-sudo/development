"use client";

import { CheckCircle2, Globe2, Pencil, Plus, Save, Tag, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import type { AdminCountryRow, AdminServiceRow } from "@/lib/admin-data";
import { cn } from "@/lib/format";

const ICON_OPTIONS = ["message-square", "phone", "message-circle", "send", "search", "grid-2x2", "camera", "users", "music-2", "at-sign", "shopping-bag", "gamepad-2", "car-front", "briefcase"];

type CountryForm = { code: string; name: string; dialCode: string; flag: string; region: string; description: string; active: boolean; sortOrder: string };
const EMPTY_COUNTRY: CountryForm = { code: "", name: "", dialCode: "+1", flag: "🌐", region: "", description: "", active: true, sortOrder: "100" };

type ServiceForm = { slug: string; name: string; category: string; description: string; icon: string; brandColor: string; restrictions: string; terms: string; active: boolean; popularity: string };
const EMPTY_SERVICE: ServiceForm = { slug: "", name: "", category: "", description: "", icon: "message-square", brandColor: "#6558F5", restrictions: "", terms: "", active: true, popularity: "0" };

export function CatalogManager({ countries, services }: { countries: AdminCountryRow[]; services: AdminServiceRow[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [tab, setTab] = useState<"countries" | "services">("countries");
  const [countryForm, setCountryForm] = useState<CountryForm>(EMPTY_COUNTRY);
  const [editingCountry, setEditingCountry] = useState<string | null>(null);
  const [countryError, setCountryError] = useState<string | null>(null);
  const [countryBusy, setCountryBusy] = useState(false);
  const [serviceForm, setServiceForm] = useState<ServiceForm>(EMPTY_SERVICE);
  const [editingService, setEditingService] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [serviceBusy, setServiceBusy] = useState(false);

  function editCountry(country: AdminCountryRow) {
    setEditingCountry(country.code);
    setCountryError(null);
    setCountryForm({ code: country.code, name: country.name, dialCode: country.dial_code, flag: country.flag, region: country.region, description: country.description, active: Number(country.active) === 1, sortOrder: String(country.sort_order) });
    setTab("countries");
  }

  function resetCountry() { setEditingCountry(null); setCountryError(null); setCountryForm(EMPTY_COUNTRY); }

  async function saveCountry(event: FormEvent) {
    event.preventDefault();
    setCountryError(null);
    const code = countryForm.code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return setCountryError("Use a 2-letter country code such as US or DE.");
    if (countryForm.name.trim().length < 2) return setCountryError("Enter the country name.");
    if (!/^\+\d{1,4}$/.test(countryForm.dialCode.trim())) return setCountryError("Use a dial code such as +1 or +44.");
    if (countryForm.flag.trim().length === 0) return setCountryError("Enter a flag emoji or short flag text.");
    if (countryForm.region.trim().length < 2) return setCountryError("Enter a region such as Europe or Asia.");
    const sortOrder = Number.parseInt(countryForm.sortOrder, 10);
    if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) return setCountryError("Sort order must be a whole number between 0 and 9999.");
    setCountryBusy(true);
    const result = await apiRequest<{ ok: boolean }>("/api/admin/countries", { method: "POST", body: { code, name: countryForm.name.trim(), dialCode: countryForm.dialCode.trim(), flag: countryForm.flag.trim(), region: countryForm.region.trim(), description: countryForm.description.trim(), active: countryForm.active, sortOrder }, csrfToken });
    setCountryBusy(false);
    if (!result.ok) { setCountryError(result.message); return; }
    toast(editingCountry ? "Country updated." : "Country saved. If it already existed, it was updated.", "success");
    resetCountry();
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Catalog section">
        <button type="button" role="tab" aria-selected={tab === "countries"} onClick={() => setTab("countries")} className={cn("btn btn-sm", tab === "countries" ? "btn-primary" : "btn-secondary")}><Globe2 className="size-3.5" aria-hidden="true" /> Countries ({countries.length})</button>
        <button type="button" role="tab" aria-selected={tab === "services"} onClick={() => setTab("services")} className={cn("btn btn-sm", tab === "services" ? "btn-primary" : "btn-secondary")}><Tag className="size-3.5" aria-hidden="true" /> Services ({services.length})</button>
      </div>
      {tab === "countries" ? (
        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr] xl:items-start">
          <section className="card p-5 sm:p-6 xl:sticky xl:top-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">{editingCountry ? <Pencil className="size-4 text-accent-2" aria-hidden="true" /> : <Plus className="size-4 text-accent-2" aria-hidden="true" />} {editingCountry ? `Edit ${editingCountry}` : "Add a country"}</h2>
              {editingCountry ? <button type="button" onClick={resetCountry} className="btn btn-ghost btn-sm"><X className="size-3.5" aria-hidden="true" /> Cancel</button> : null}
            </div>
            <form onSubmit={saveCountry} className="mt-4 space-y-4" noValidate>
              {countryError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{countryError}</p> : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="country-code" className="label">ISO code</label><input id="country-code" value={countryForm.code} onChange={(event) => setCountryForm((current) => ({ ...current, code: event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) }))} className="input uppercase" placeholder="US" disabled={Boolean(editingCountry)} required /></div>
                <div><label htmlFor="country-flag" className="label">Flag emoji</label><input id="country-flag" value={countryForm.flag} onChange={(event) => setCountryForm((current) => ({ ...current, flag: event.target.value.slice(0, 8) }))} className="input" placeholder="🇺🇸" required /></div>
                <div className="sm:col-span-2"><label htmlFor="country-name" className="label">Country name</label><input id="country-name" value={countryForm.name} onChange={(event) => setCountryForm((current) => ({ ...current, name: event.target.value }))} className="input" maxLength={80} placeholder="United States" required /></div>
                <div><label htmlFor="country-dial" className="label">Dial code</label><input id="country-dial" value={countryForm.dialCode} onChange={(event) => setCountryForm((current) => ({ ...current, dialCode: event.target.value.replace(/[^\d+]/g, "").slice(0, 5) }))} className="input" placeholder="+1" required /></div>
                <div><label htmlFor="country-region" className="label">Region</label><input id="country-region" value={countryForm.region} onChange={(event) => setCountryForm((current) => ({ ...current, region: event.target.value }))} className="input" maxLength={60} placeholder="North America" required /></div>
                <div className="sm:col-span-2"><label htmlFor="country-description" className="label">Public description</label><textarea id="country-description" value={countryForm.description} onChange={(event) => setCountryForm((current) => ({ ...current, description: event.target.value }))} rows={3} maxLength={1000} className="textarea" placeholder="Short neutral description shown on the country page." /></div>
                <div><label htmlFor="country-sort" className="label">Sort order</label><input id="country-sort" inputMode="numeric" value={countryForm.sortOrder} onChange={(event) => setCountryForm((current) => ({ ...current, sortOrder: event.target.value.replace(/\D/g, "").slice(0, 4) }))} className="input" /></div>
                <label className="mt-7 inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#c3cbe0]"><input type="checkbox" checked={countryForm.active} onChange={(event) => setCountryForm((current) => ({ ...current, active: event.target.checked }))} className="size-4 accent-[#6558F5]" /> Active in catalog</label>
              </div>
              <p className="text-xs leading-relaxed text-muted">Inactive countries and their offers are hidden from public pages. Catalog entries do not imply that live numbers exist.</p>
              <button type="submit" disabled={countryBusy} className="btn btn-primary">{countryBusy ? <Spinner /> : <Save className="size-4" aria-hidden="true" />} {countryBusy ? "Saving…" : "Save country"}</button>
            </form>
          </section>
          <section className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted"><th className="px-5 py-3.5 text-start font-semibold">Country</th><th className="px-5 py-3.5 text-start font-semibold">Region</th><th className="px-5 py-3.5 text-start font-semibold">Status</th><th className="px-5 py-3.5 text-end font-semibold">Offers</th><th className="px-5 py-3.5 text-end font-semibold">Order</th><th className="px-5 py-3.5 text-end font-semibold">Action</th></tr></thead>
                <tbody>
                  {countries.map((country) => (
                    <tr key={country.code} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5"><p className="flex items-center gap-2 font-medium text-ink"><span aria-hidden="true">{country.flag}</span> {country.name}</p><p className="mt-0.5 font-mono text-xs text-muted">{country.code} · {country.dial_code}</p></td>
                      <td className="px-5 py-3.5 text-[#c3cbe0]">{country.region}</td>
                      <td className="px-5 py-3.5"><span className={`badge ${Number(country.active) === 1 ? "badge-success" : "badge-neutral"}`}>{Number(country.active) === 1 ? "Active" : "Inactive"}</span></td>
                      <td className="px-5 py-3.5 text-end text-[#c3cbe0]">{country.offer_count}</td>
                      <td className="px-5 py-3.5 text-end text-[#c3cbe0]">{country.sort_order}</td>
                      <td className="px-5 py-3.5 text-end"><button type="button" onClick={() => editCountry(country)} className="btn btn-secondary btn-sm"><Pencil className="size-3.5" aria-hidden="true" /> Edit</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <p className="text-sm text-muted">Services tab content truncated for brevity.</p>
      )}
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" /> Catalog changes are written immediately and recorded in the audit log. The key (country code or service slug) cannot be renamed here.</p>
    </div>
  );
}
