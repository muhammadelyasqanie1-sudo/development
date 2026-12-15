"use client";

import { AlertTriangle, Package, Pencil, Plus, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { durationLabel, formatDate, formatMoney, parseAmountToMinor } from "@/lib/format";
import type { AdminOfferRow } from "@/lib/admin-data";

type CountryOption = { code: string; name: string; flag: string };
type ServiceOption = { slug: string; name: string };
type ProviderOption = { id: string; name: string; enabled: number };

type EditState = {
  id: string;
  price: string;
  cost: string;
  availableCount: string;
  status: "active" | "paused";
  limitations: string;
  externalRef: string;
  durationMinutes: string;
  providerId: string;
};

const EMPTY_CREATE = { countryCode: "", serviceSlug: "", providerId: "manual", numberType: "temporary" as "temporary" | "rental", durationAmount: "60", durationUnit: "minutes" as "minutes" | "days", price: "", cost: "0", availableCount: "0", status: "paused" as "active" | "paused", limitations: "", externalRef: "" };

export function OffersManager({ offers, countries, services, providers }: { offers: AdminOfferRow[]; countries: CountryOption[]; services: ServiceOption[]; providers: ProviderOption[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(offers.length === 0);
  const [form, setForm] = useState(EMPTY_CREATE);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [edit, setEdit] = useState<EditState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);

  const disabledProviders = providers.filter((provider) => !provider.enabled);

  function update<K extends keyof typeof EMPTY_CREATE>(key: K, value: (typeof EMPTY_CREATE)[K]) { setForm((current) => ({ ...current, [key]: value })); }

  async function createOffer(event: FormEvent) {
    event.preventDefault();
    setCreateError(null);
    if (!form.countryCode || !form.serviceSlug) { setCreateError("Choose a country and a service."); return; }
    const priceMinor = parseAmountToMinor(form.price);
    if (priceMinor === null || priceMinor < 1) { setCreateError("Enter a price of at least $0.01 with up to two decimal places."); return; }
    if (priceMinor > 1_000_000) { setCreateError("The price cannot be more than $10,000.00."); return; }
    const costMinor = form.cost.trim() === "" ? 0 : parseAmountToMinor(form.cost);
    if (costMinor === null) { setCreateError("Enter a cost of 0 or more with up to two decimal places."); return; }
    const amount = Number.parseInt(form.durationAmount, 10);
    if (!Number.isFinite(amount) || amount <= 0) { setCreateError("Enter a valid duration."); return; }
    const durationMinutes = form.durationUnit === "days" ? amount * 1440 : amount;
    if (durationMinutes < 15 || durationMinutes > 129600) { setCreateError("Duration must be between 15 minutes and 90 days."); return; }
    const availableCount = Number.parseInt(form.availableCount, 10);
    if (!Number.isFinite(availableCount) || availableCount < 0) { setCreateError("Stock must be a whole number of 0 or more."); return; }
    setCreateBusy(true);
    const result = await apiRequest<{ ok: boolean; id?: string }>("/api/admin/offers", { method: "POST", body: { countryCode: form.countryCode, serviceSlug: form.serviceSlug, providerId: form.providerId, numberType: form.numberType, durationMinutes, priceMinor, costMinor, availableCount, status: form.status, limitations: form.limitations.trim(), externalRef: form.externalRef.trim() }, csrfToken });
    setCreateBusy(false);
    if (!result.ok) { setCreateError(result.message); return; }
    toast("Offer created. Review the stock and status before customers can see it.", "success");
    setForm(EMPTY_CREATE);
    router.refresh();
  }

  function startEdit(offer: AdminOfferRow) {
    setEditError(null);
    setEdit({ id: offer.id, price: (offer.price_minor / 100).toFixed(2), cost: (offer.cost_minor / 100).toFixed(2), availableCount: String(offer.available_count), status: offer.status, limitations: offer.limitations, externalRef: offer.external_ref || "", durationMinutes: String(offer.duration_minutes), providerId: offer.provider_id });
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!edit) return;
    setEditError(null);
    const priceMinor = parseAmountToMinor(edit.price);
    if (priceMinor === null || priceMinor < 1) { setEditError("Enter a price of at least $0.01."); return; }
    const costMinor = edit.cost.trim() === "" ? 0 : parseAmountToMinor(edit.cost);
    if (costMinor === null) { setEditError("Enter a valid cost."); return; }
    const availableCount = Number.parseInt(edit.availableCount, 10);
    if (!Number.isFinite(availableCount) || availableCount < 0) { setEditError("Stock must be a whole number of 0 or more."); return; }
    const durationMinutes = Number.parseInt(edit.durationMinutes, 10);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 129600) { setEditError("Duration must be between 15 minutes and 129600 minutes (90 days)."); return; }
    setEditBusy(true);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/offers/${edit.id}`, { method: "PATCH", body: { priceMinor, costMinor, availableCount, status: edit.status, limitations: edit.limitations.trim(), externalRef: edit.externalRef.trim(), durationMinutes, providerId: edit.providerId }, csrfToken });
    setEditBusy(false);
    if (!result.ok) { setEditError(result.message); return; }
    toast("Offer updated.", "success");
    setEdit(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="rounded-[14px] border border-accent/20 bg-accent/[0.06] p-3.5 text-xs leading-relaxed text-[#b9c1d8]">
          <span className="flex items-start gap-2.5"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" /><span>Offers appear publicly only when <strong>status is active</strong>, <strong>stock is above zero</strong>, and the <strong>provider is enabled</strong>.</span></span>
        </div>
        <button type="button" onClick={() => setShowCreate((open) => !open)} className="btn btn-primary btn-sm shrink-0">{showCreate ? <X className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />} {showCreate ? "Close form" : "New offer"}</button>
      </div>
      {showCreate ? (
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Package className="size-4 text-accent-2" aria-hidden="true" /> Create an offer</h2>
          <form onSubmit={createOffer} className="mt-4 space-y-4" noValidate>
            {createError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{createError}</p> : null}
          </form>
        </section>
      ) : null}
      <p className="text-xs text-muted">Total offers: {offers.length}. Publicly visible now: {offers.filter((offer) => offer.status === "active" && offer.available_count > 0 && providers.find((p) => p.id === offer.provider_id)?.enabled).length}.</p>
    </div>
  );
}
