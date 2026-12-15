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

const EMPTY_CREATE = {
  countryCode: "",
  serviceSlug: "",
  providerId: "manual",
  numberType: "temporary" as "temporary" | "rental",
  durationAmount: "60",
  durationUnit: "minutes" as "minutes" | "days",
  price: "",
  cost: "0",
  availableCount: "0",
  status: "paused" as "active" | "paused",
  limitations: "",
  externalRef: "",
};

export function OffersManager({
  offers,
  countries,
  services,
  providers,
}: {
  offers: AdminOfferRow[];
  countries: CountryOption[];
  services: ServiceOption[];
  providers: ProviderOption[];
}) {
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

  function update<K extends keyof typeof EMPTY_CREATE>(key: K, value: (typeof EMPTY_CREATE)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function createOffer(event: FormEvent) {
    event.preventDefault();
    setCreateError(null);
    if (!form.countryCode || !form.serviceSlug) {
      setCreateError("Choose a country and a service.");
      return;
    }
    const priceMinor = parseAmountToMinor(form.price);
    if (priceMinor === null || priceMinor < 1) {
      setCreateError("Enter a price of at least $0.01 with up to two decimal places.");
      return;
    }
    if (priceMinor > 1_000_000) {
      setCreateError("The price cannot be more than $10,000.00.");
      return;
    }
    const costMinor = form.cost.trim() === "" ? 0 : parseAmountToMinor(form.cost);
    if (costMinor === null) {
      setCreateError("Enter a cost of 0 or more with up to two decimal places.");
      return;
    }
    const amount = Number.parseInt(form.durationAmount, 10);
    if (!Number.isFinite(amount) || amount <= 0) {
      setCreateError("Enter a valid duration.");
      return;
    }
    const durationMinutes = form.durationUnit === "days" ? amount * 1440 : amount;
    if (durationMinutes < 15 || durationMinutes > 129600) {
      setCreateError("Duration must be between 15 minutes and 90 days.");
      return;
    }
    const availableCount = Number.parseInt(form.availableCount, 10);
    if (!Number.isFinite(availableCount) || availableCount < 0) {
      setCreateError("Stock must be a whole number of 0 or more.");
      return;
    }
    setCreateBusy(true);
    const result = await apiRequest<{ ok: boolean; id?: string }>("/api/admin/offers", {
      method: "POST",
      body: {
        countryCode: form.countryCode,
        serviceSlug: form.serviceSlug,
        providerId: form.providerId,
        numberType: form.numberType,
        durationMinutes,
        priceMinor,
        costMinor,
        availableCount,
        status: form.status,
        limitations: form.limitations.trim(),
        externalRef: form.externalRef.trim(),
      },
      csrfToken,
    });
    setCreateBusy(false);
    if (!result.ok) {
      setCreateError(result.message);
      return;
    }
    toast("Offer created. Review the stock and status before customers can see it.", "success");
    setForm(EMPTY_CREATE);
    router.refresh();
  }

  function startEdit(offer: AdminOfferRow) {
    setEditError(null);
    setEdit({
      id: offer.id,
      price: (offer.price_minor / 100).toFixed(2),
      cost: (offer.cost_minor / 100).toFixed(2),
      availableCount: String(offer.available_count),
      status: offer.status,
      limitations: offer.limitations,
      externalRef: offer.external_ref || "",
      durationMinutes: String(offer.duration_minutes),
      providerId: offer.provider_id,
    });
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    if (!edit) return;
    setEditError(null);
    const priceMinor = parseAmountToMinor(edit.price);
    if (priceMinor === null || priceMinor < 1) {
      setEditError("Enter a price of at least $0.01.");
      return;
    }
    const costMinor = edit.cost.trim() === "" ? 0 : parseAmountToMinor(edit.cost);
    if (costMinor === null) {
      setEditError("Enter a valid cost.");
      return;
    }
    const availableCount = Number.parseInt(edit.availableCount, 10);
    if (!Number.isFinite(availableCount) || availableCount < 0) {
      setEditError("Stock must be a whole number of 0 or more.");
      return;
    }
    const durationMinutes = Number.parseInt(edit.durationMinutes, 10);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 129600) {
      setEditError("Duration must be between 15 minutes and 129600 minutes (90 days).");
      return;
    }
    setEditBusy(true);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/offers/${edit.id}`, {
      method: "PATCH",
      body: {
        priceMinor,
        costMinor,
        availableCount,
        status: edit.status,
        limitations: edit.limitations.trim(),
        externalRef: edit.externalRef.trim(),
        durationMinutes,
        providerId: edit.providerId,
      },
      csrfToken,
    });
    setEditBusy(false);
    if (!result.ok) {
      setEditError(result.message);
      return;
    }
    toast("Offer updated.", "success");
    setEdit(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="rounded-[14px] border border-accent/20 bg-accent/[0.06] p-3.5 text-xs leading-relaxed text-[#b9c1d8]">
          <span className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <span>
              Offers appear publicly only when <strong>status is active</strong>, <strong>stock is above zero</strong>, and the <strong>provider is enabled</strong>. Record only stock you can actually supply. For manual offers, staff must assign a real number after payment.
            </span>
          </span>
        </div>
        <button type="button" onClick={() => setShowCreate((open) => !open)} className="btn btn-primary btn-sm shrink-0">
          {showCreate ? <X className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
          {showCreate ? "Close form" : "New offer"}
        </button>
      </div>

      {showCreate ? (
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Package className="size-4 text-accent-2" aria-hidden="true" /> Create an offer</h2>
          <form onSubmit={createOffer} className="mt-4 space-y-4" noValidate>
            {createError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{createError}</p> : null}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label htmlFor="new-offer-country" className="label">Country</label>
                <select id="new-offer-country" value={form.countryCode} onChange={(event) => update("countryCode", event.target.value)} className="select" required>
                  <option value="">Choose a country…</option>
                  {countries.map((country) => <option key={country.code} value={country.code}>{country.flag} {country.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="new-offer-service" className="label">Service</label>
                <select id="new-offer-service" value={form.serviceSlug} onChange={(event) => update("serviceSlug", event.target.value)} className="select" required>
                  <option value="">Choose a service…</option>
                  {services.map((service) => <option key={service.slug} value={service.slug}>{service.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="new-offer-provider" className="label">Fulfilment provider</label>
                <select id="new-offer-provider" value={form.providerId} onChange={(event) => update("providerId", event.target.value)} className="select">
                  {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}{provider.enabled ? "" : " (disabled)"}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="new-offer-type" className="label">Number type</label>
                <select id="new-offer-type" value={form.numberType} onChange={(event) => update("numberType", event.target.value as "temporary" | "rental")} className="select">
                  <option value="temporary">Temporary</option>
                  <option value="rental">Rental</option>
                </select>
              </div>
              <div>
                <label htmlFor="new-offer-duration" className="label">Duration</label>
                <div className="flex gap-2">
                  <input id="new-offer-duration" inputMode="numeric" value={form.durationAmount} onChange={(event) => update("durationAmount", event.target.value.replace(/\D/g, "").slice(0, 6))} className="input" placeholder="60" />
                  <select value={form.durationUnit} onChange={(event) => update("durationUnit", event.target.value as "minutes" | "days")} className="select w-[130px]" aria-label="Duration unit">
                    <option value="minutes">Minutes</option>
                    <option value="days">Days</option>
                  </select>
                </div>
                <p className="mt-1.5 text-xs text-muted">15 minutes to 90 days.</p>
              </div>
              <div>
                <label htmlFor="new-offer-price" className="label">Price to customer (USD)</label>
                <input id="new-offer-price" inputMode="decimal" value={form.price} onChange={(event) => update("price", event.target.value.replace(/[^\d.]/g, "").slice(0, 9))} className="input" placeholder="1.50" />
              </div>
              <div>
                <label htmlFor="new-offer-cost" className="label">Provider cost (USD) <span className="font-normal text-muted">(optional)</span></label>
                <input id="new-offer-cost" inputMode="decimal" value={form.cost} onChange={(event) => update("cost", event.target.value.replace(/[^\d.]/g, "").slice(0, 9))} className="input" placeholder="0.80" />
              </div>
              <div>
                <label htmlFor="new-offer-stock" className="label">Verified stock</label>
                <input id="new-offer-stock" inputMode="numeric" value={form.availableCount} onChange={(event) => update("availableCount", event.target.value.replace(/\D/g, "").slice(0, 6))} className="input" placeholder="0" />
              </div>
              <div>
                <label htmlFor="new-offer-status" className="label">Visibility</label>
                <select id="new-offer-status" value={form.status} onChange={(event) => update("status", event.target.value as "active" | "paused")} className="select">
                  <option value="paused">Paused (hidden from customers)</option>
                  <option value="active">Active (visible when stock &gt; 0)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="new-offer-ref" className="label">External reference <span className="font-normal text-muted">(optional, for Twilio or manual tracking)</span></label>
                <input id="new-offer-ref" value={form.externalRef} onChange={(event) => update("externalRef", event.target.value)} className="input" maxLength={200} placeholder="Provider SKU or number pool reference" />
              </div>
              <div className="sm:col-span-2 xl:col-span-4">
                <label htmlFor="new-offer-limitations" className="label">Usage limitations <span className="font-normal text-muted">(shown to customers)</span></label>
                <textarea id="new-offer-limitations" value={form.limitations} onChange={(event) => update("limitations", event.target.value)} rows={2} maxLength={1000} className="textarea" placeholder="e.g. Works for one account only. Some services reject VoIP or virtual numbers." />
              </div>
            </div>
            <button type="submit" disabled={createBusy} className="btn btn-primary">
              {createBusy ? <Spinner /> : <Plus className="size-4" aria-hidden="true" />}
              {createBusy ? "Creating offer…" : "Create offer"}
            </button>
            <p className="text-xs leading-relaxed text-muted">
              Drafts are safest: create an offer as Paused with zero stock, confirm the real price and stock, then switch it to Active. The marketplace shows &quot;Live inventory unavailable&quot; while no active offer has stock.
            </p>
          </form>
        </section>
      ) : null}

      {disabledProviders.length > 0 ? (
        <p className="text-xs leading-relaxed text-muted">
          Disabled provider{disabledProviders.length === 1 ? "" : "s"}: {disabledProviders.map((provider) => provider.name).join(", ")}. Offers that use a disabled provider never appear in the public marketplace.
        </p>
      ) : null}

      {offers.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-4 grid size-12 place-items-center rounded-[14px] border border-line-strong bg-elevated/70 text-muted"><Package className="size-5" aria-hidden="true" /></span>
          <h2 className="text-base font-semibold text-ink">No offers exist yet</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">Create the first offer with real price and verified stock. Customers cannot see any offer until it is Active with stock above zero and its provider is enabled.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead>
                <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                  <th className="px-5 py-3.5 text-start font-semibold">Offer</th>
                  <th className="px-5 py-3.5 text-start font-semibold">Provider</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Price</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Cost</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Stock</th>
                  <th className="px-5 py-3.5 text-start font-semibold">Visibility</th>
                  <th className="px-5 py-3.5 text-start font-semibold">Updated</th>
                  <th className="px-5 py-3.5 text-end font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => {
                  const provider = providers.find((item) => item.id === offer.provider_id);
                  const publicVisible = offer.status === "active" && offer.available_count > 0 && Boolean(provider?.enabled);
                  const editing = edit?.id === offer.id;
                  return (
                    <FragmentRow
                      key={offer.id}
                      offer={offer}
                      publicVisible={publicVisible}
                      providerEnabled={Boolean(provider?.enabled)}
                      editing={editing}
                      edit={edit}
                      setEdit={setEdit}
                      startEdit={() => startEdit(offer)}
                      cancelEdit={() => { setEdit(null); setEditError(null); }}
                      saveEdit={saveEdit}
                      editBusy={editBusy}
                      editError={editError}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-xs text-muted">Total offers: {offers.length}. Publicly visible now: {offers.filter((offer) => offer.status === "active" && offer.available_count > 0 && providers.find((p) => p.id === offer.provider_id)?.enabled).length}.</p>
    </div>
  );
}

function FragmentRow({
  offer,
  publicVisible,
  providerEnabled,
  editing,
  edit,
  setEdit,
  startEdit,
  cancelEdit,
  saveEdit,
  editBusy,
  editError,
}: {
  offer: AdminOfferRow;
  publicVisible: boolean;
  providerEnabled: boolean;
  editing: boolean;
  edit: EditState | null;
  setEdit: (updater: (current: EditState | null) => EditState | null) => void;
  startEdit: () => void;
  cancelEdit: () => void;
  saveEdit: (event: FormEvent) => void;
  editBusy: boolean;
  editError: string | null;
}) {
  return (
    <>
      <tr className="border-b border-line/70 hover:bg-white/[0.02]">
        <td className="px-5 py-4">
          <p className="flex items-center gap-2 font-medium text-ink"><span aria-hidden="true">{offer.country_flag}</span> {offer.country_name} · {offer.service_name}</p>
          <p className="mt-0.5 text-xs text-muted">{offer.number_type === "rental" ? "Rental" : "Temporary"} · {durationLabel(offer.duration_minutes)} · <span className="font-mono">{offer.id}</span></p>
        </td>
        <td className="px-5 py-4">
          <p className="text-[#d7dcf2]">{offer.provider_name}</p>
          {!providerEnabled ? <p className="mt-0.5 text-xs text-[#ff9baa]">Provider disabled</p> : null}
        </td>
        <td className="whitespace-nowrap px-5 py-4 text-end font-semibold text-ink">{formatMoney(offer.price_minor, offer.currency)}</td>
        <td className="whitespace-nowrap px-5 py-4 text-end text-[#c3cbe0]">{formatMoney(offer.cost_minor, offer.currency)}</td>
        <td className="px-5 py-4 text-end font-semibold text-ink">{offer.available_count}</td>
        <td className="px-5 py-4">
          <div className="flex flex-col items-start gap-1">
            <span className={`badge ${offer.status === "active" ? "badge-success" : "badge-neutral"}`}>{offer.status === "active" ? "Active" : "Paused"}</span>
            <span className={`text-[0.68rem] ${publicVisible ? "text-success" : "text-muted"}`}>{publicVisible ? "Visible to customers" : offer.status === "active" && offer.available_count === 0 ? "Hidden: no stock" : offer.status === "active" && !providerEnabled ? "Hidden: provider off" : "Hidden from customers"}</span>
          </div>
        </td>
        <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(offer.updated_at, true)}</td>
        <td className="px-5 py-4 text-end">
          <button type="button" onClick={editing ? cancelEdit : startEdit} className="btn btn-secondary btn-sm">
            {editing ? <X className="size-3.5" aria-hidden="true" /> : <Pencil className="size-3.5" aria-hidden="true" />} {editing ? "Close" : "Edit"}
          </button>
        </td>
      </tr>
      {editing && edit ? (
        <tr className="border-b border-line/70 bg-[#0a0e1b]/70">
          <td colSpan={8} className="px-5 py-5">
            <form onSubmit={saveEdit} className="space-y-4" noValidate>
              <p className="text-sm font-semibold text-ink">Edit {offer.country_name} · {offer.service_name}</p>
              {editError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-xs text-[#ffb2be]" role="alert">{editError}</p> : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor={`edit-price-${offer.id}`} className="label">Price (USD)</label>
                  <input id={`edit-price-${offer.id}`} inputMode="decimal" value={edit.price} onChange={(event) => setEdit((current) => (current ? { ...current, price: event.target.value.replace(/[^\d.]/g, "").slice(0, 9) } : current))} className="input" />
                </div>
                <div>
                  <label htmlFor={`edit-cost-${offer.id}`} className="label">Provider cost (USD)</label>
                  <input id={`edit-cost-${offer.id}`} inputMode="decimal" value={edit.cost} onChange={(event) => setEdit((current) => (current ? { ...current, cost: event.target.value.replace(/[^\d.]/g, "").slice(0, 9) } : current))} className="input" />
                </div>
                <div>
                  <label htmlFor={`edit-stock-${offer.id}`} className="label">Verified stock</label>
                  <input id={`edit-stock-${offer.id}`} inputMode="numeric" value={edit.availableCount} onChange={(event) => setEdit((current) => (current ? { ...current, availableCount: event.target.value.replace(/\D/g, "").slice(0, 6) } : current))} className="input" />
                </div>
                <div>
                  <label htmlFor={`edit-status-${offer.id}`} className="label">Visibility</label>
                  <select id={`edit-status-${offer.id}`} value={edit.status} onChange={(event) => setEdit((current) => (current ? { ...current, status: event.target.value as "active" | "paused" } : current))} className="select">
                    <option value="paused">Paused</option>
                    <option value="active">Active</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`edit-duration-${offer.id}`} className="label">Duration (minutes)</label>
                  <input id={`edit-duration-${offer.id}`} inputMode="numeric" value={edit.durationMinutes} onChange={(event) => setEdit((current) => (current ? { ...current, durationMinutes: event.target.value.replace(/\D/g, "").slice(0, 6) } : current))} className="input" />
                  <p className="mt-1.5 text-xs text-muted">15 to 129600 minutes (90 days).</p>
                </div>
                <div>
                  <label htmlFor={`edit-provider-${offer.id}`} className="label">Provider</label>
                  <select id={`edit-provider-${offer.id}`} value={edit.providerId} onChange={(event) => setEdit((current) => (current ? { ...current, providerId: event.target.value } : current))} className="select">
                    {["manual", "twilio"].map((providerId) => <option key={providerId} value={providerId}>{providerId}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`edit-ref-${offer.id}`} className="label">External reference</label>
                  <input id={`edit-ref-${offer.id}`} value={edit.externalRef} onChange={(event) => setEdit((current) => (current ? { ...current, externalRef: event.target.value } : current))} className="input" maxLength={200} />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label htmlFor={`edit-limitations-${offer.id}`} className="label">Usage limitations</label>
                  <textarea id={`edit-limitations-${offer.id}`} value={edit.limitations} onChange={(event) => setEdit((current) => (current ? { ...current, limitations: event.target.value } : current))} rows={2} maxLength={1000} className="textarea" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={editBusy} className="btn btn-primary btn-sm">{editBusy ? <Spinner /> : <Save className="size-3.5" aria-hidden="true" />} {editBusy ? "Saving…" : "Save changes"}</button>
                <button type="button" onClick={cancelEdit} disabled={editBusy} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}
