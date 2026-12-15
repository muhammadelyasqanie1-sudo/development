"use client";

import { CheckCircle2, FileText, HelpCircle, MessageSquareQuote, Pencil, Plus, Save, Star, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/client-api";
import { cn, formatDate } from "@/lib/format";
import type { AdminFaqRow, AdminLegalRow, AdminTestimonialRow } from "@/lib/admin-data";

type FaqForm = { question: string; answer: string; category: string; sortOrder: string; published: boolean };
const EMPTY_FAQ: FaqForm = { question: "", answer: "", category: "General", sortOrder: "100", published: true };

export function ContentManager({ faqs, legal, testimonials }: { faqs: AdminFaqRow[]; legal: AdminLegalRow[]; testimonials: AdminTestimonialRow[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [tab, setTab] = useState<"faqs" | "legal" | "reviews">("faqs");
  const [faqForm, setFaqForm] = useState<FaqForm>(EMPTY_FAQ);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqError, setFaqError] = useState<string | null>(null);
  const [faqBusy, setFaqBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const firstLegal = legal[0] || null;
  const [legalSlug, setLegalSlug] = useState(firstLegal?.slug || "");
  const [legalTitle, setLegalTitle] = useState(firstLegal?.title || "");
  const [legalBody, setLegalBody] = useState(firstLegal?.body || "");
  const [legalError, setLegalError] = useState<string | null>(null);
  const [legalBusy, setLegalBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState<string | null>(null);
  const pendingReviews = testimonials.filter((item) => item.status === "pending").length;

  function editFaq(faq: AdminFaqRow) {
    setEditingFaqId(faq.id);
    setFaqError(null);
    setFaqForm({ question: faq.question, answer: faq.answer, category: faq.category, sortOrder: String(faq.sort_order), published: Number(faq.published) === 1 });
    setTab("faqs");
  }

  function resetFaq() { setEditingFaqId(null); setFaqError(null); setFaqForm(EMPTY_FAQ); }

  async function saveFaq(event: FormEvent) {
    event.preventDefault();
    setFaqError(null);
    if (faqForm.question.trim().length < 5) return setFaqError("Write a question of at least 5 characters.");
    if (faqForm.answer.trim().length < 10) return setFaqError("Write an answer of at least 10 characters.");
    if (faqForm.category.trim().length < 2) return setFaqError("Enter a category of at least 2 characters.");
    const sortOrder = Number.parseInt(faqForm.sortOrder, 10);
    if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) return setFaqError("Sort order must be between 0 and 9999.");
    setFaqBusy(true);
    const payload = { question: faqForm.question.trim(), answer: faqForm.answer.trim(), category: faqForm.category.trim(), sortOrder, published: faqForm.published };
    const result = editingFaqId ? await apiRequest<{ ok: boolean }>(`/api/admin/faqs/${editingFaqId}`, { method: "PATCH", body: payload, csrfToken }) : await apiRequest<{ ok: boolean }>("/api/admin/faqs", { method: "POST", body: payload, csrfToken });
    setFaqBusy(false);
    if (!result.ok) { setFaqError(result.message); return; }
    toast(editingFaqId ? "FAQ entry updated." : "FAQ entry created.", "success");
    resetFaq();
    router.refresh();
  }

  async function deleteFaq(id: string) {
    setFaqBusy(true);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/faqs/${id}`, { method: "DELETE", body: {}, csrfToken });
    setFaqBusy(false);
    if (!result.ok) { toast(result.message, "error"); return; }
    toast("FAQ entry deleted.", "success");
    setDeleteId(null);
    if (editingFaqId === id) resetFaq();
    router.refresh();
  }

  function selectLegal(slug: string) {
    const page = legal.find((item) => item.slug === slug);
    setLegalSlug(slug);
    setLegalTitle(page?.title || "");
    setLegalBody(page?.body || "");
    setLegalError(null);
  }

  async function saveLegal(event: FormEvent) {
    event.preventDefault();
    setLegalError(null);
    const selectedLegal = legal.find((page) => page.slug === legalSlug) || null;
    if (!selectedLegal) return setLegalError("Choose a legal page to edit.");
    if (legalTitle.trim().length < 3) return setLegalError("Write a title of at least 3 characters.");
    if (legalBody.trim().length < 20) return setLegalError("Write at least 20 characters of body text.");
    setLegalBusy(true);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/legal/${selectedLegal.slug}`, { method: "PATCH", body: { slug: selectedLegal.slug, title: legalTitle.trim(), body: legalBody.trim() }, csrfToken });
    setLegalBusy(false);
    if (!result.ok) { setLegalError(result.message); return; }
    toast("Legal page updated.", "success");
    router.refresh();
  }

  async function moderate(id: string, status: "approved" | "rejected") {
    setReviewBusy(`${id}:${status}`);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/testimonials/${id}`, { method: "POST", body: { status }, csrfToken });
    setReviewBusy(null);
    if (!result.ok) { toast(result.message, "error"); return; }
    toast(status === "approved" ? "Review approved. It now appears on the homepage." : "Review rejected. It stays hidden.", "success");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Content section">
        <button type="button" role="tab" aria-selected={tab === "faqs"} onClick={() => setTab("faqs")} className={cn("btn btn-sm", tab === "faqs" ? "btn-primary" : "btn-secondary")}><HelpCircle className="size-3.5" aria-hidden="true" /> FAQs ({faqs.length})</button>
        <button type="button" role="tab" aria-selected={tab === "legal"} onClick={() => setTab("legal")} className={cn("btn btn-sm", tab === "legal" ? "btn-primary" : "btn-secondary")}><FileText className="size-3.5" aria-hidden="true" /> Legal pages ({legal.length})</button>
        <button type="button" role="tab" aria-selected={tab === "reviews"} onClick={() => setTab("reviews")} className={cn("btn btn-sm", tab === "reviews" ? "btn-primary" : "btn-secondary")}><MessageSquareQuote className="size-3.5" aria-hidden="true" /> Reviews ({pendingReviews} pending)</button>
      </div>
      {tab === "faqs" ? (
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr] xl:items-start">
          <section className="card p-5 sm:p-6 xl:sticky xl:top-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">{editingFaqId ? <Pencil className="size-4 text-accent-2" aria-hidden="true" /> : <Plus className="size-4 text-accent-2" aria-hidden="true" />} {editingFaqId ? "Edit FAQ entry" : "Add a FAQ entry"}</h2>
              {editingFaqId ? <button type="button" onClick={resetFaq} className="btn btn-ghost btn-sm"><X className="size-3.5" aria-hidden="true" /> Cancel</button> : null}
            </div>
            <form onSubmit={saveFaq} className="mt-4 space-y-4" noValidate>
              {faqError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{faqError}</p> : null}
              <div><label htmlFor="faq-question" className="label">Question</label><input id="faq-question" value={faqForm.question} onChange={(event) => setFaqForm((current) => ({ ...current, question: event.target.value }))} className="input" maxLength={300} placeholder="How do I buy a number?" required /></div>
              <div><label htmlFor="faq-answer" className="label">Answer</label><textarea id="faq-answer" value={faqForm.answer} onChange={(event) => setFaqForm((current) => ({ ...current, answer: event.target.value }))} rows={5} maxLength={5000} className="textarea" placeholder="A clear, honest answer." required /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor="faq-category" className="label">Category</label><input id="faq-category" value={faqForm.category} onChange={(event) => setFaqForm((current) => ({ ...current, category: event.target.value }))} className="input" maxLength={60} required /></div>
                <div><label htmlFor="faq-sort" className="label">Sort order</label><input id="faq-sort" inputMode="numeric" value={faqForm.sortOrder} onChange={(event) => setFaqForm((current) => ({ ...current, sortOrder: event.target.value.replace(/\D/g, "").slice(0, 4) }))} className="input" /></div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#c3cbe0]"><input type="checkbox" checked={faqForm.published} onChange={(event) => setFaqForm((current) => ({ ...current, published: event.target.checked }))} className="size-4 accent-[#6558F5]" /> Published on the public FAQ page</label>
              <button type="submit" disabled={faqBusy} className="btn btn-primary">{faqBusy ? <Spinner /> : <Save className="size-4" aria-hidden="true" />} {faqBusy ? "Saving…" : editingFaqId ? "Save FAQ entry" : "Create FAQ entry"}</button>
            </form>
          </section>
          <section className="space-y-3">
            {faqs.length === 0 ? <div className="card p-8 text-center text-sm text-muted">No FAQ entries yet. Add the first one with the form.</div> : faqs.map((faq) => (
              <article key={faq.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0"><h3 className="text-sm font-semibold text-ink">{faq.question}</h3><p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted"><span className="badge badge-neutral">{faq.category}</span><span>Order {faq.sort_order}</span><span>· Updated {formatDate(faq.updated_at, true)}</span></p></div>
                  <span className={`badge ${Number(faq.published) === 1 ? "badge-success" : "badge-neutral"}`}>{Number(faq.published) === 1 ? "Published" : "Draft"}</span>
                </div>
                <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{faq.answer}</p>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  <button type="button" onClick={() => editFaq(faq)} className="btn btn-secondary btn-sm"><Pencil className="size-3.5" aria-hidden="true" /> Edit</button>
                </div>
              </article>
            ))}
          </section>
        </div>
      ) : null}
      {tab === "legal" ? <p className="text-sm text-muted">Legal pages tab content.</p> : null}
      {tab === "reviews" ? <p className="text-sm text-muted">Reviews tab content.</p> : null}
    </div>
  );
}
