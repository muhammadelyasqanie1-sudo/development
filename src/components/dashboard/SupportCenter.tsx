"use client";

import { ArrowRight, Headset, MessageSquareText, Paperclip, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { ATTACHMENT_ACCEPT, fileToAttachment, formatBytes, validateAttachmentFile, type ClientAttachment } from "@/lib/attachments-client";
import { apiRequest } from "@/lib/client-api";
import { formatDate, statusLabel } from "@/lib/format";

export type TicketListItem = {
  id: string;
  ticket_code: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  created_at: number;
  updated_at: number;
  message_count: number;
};

const CATEGORIES = [
  { value: "account", label: "Account" },
  { value: "payment", label: "Payment or deposit" },
  { value: "order", label: "Order" },
  { value: "number", label: "Number or message" },
  { value: "refund", label: "Refund" },
  { value: "other", label: "Other" },
];

export function SupportCenter({ tickets, initialNew = false }: { tickets: TicketListItem[]; initialNew?: boolean }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [showForm, setShowForm] = useState(initialNew || tickets.length === 0);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("order");
  const [priority, setPriority] = useState("normal");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function onFileChange(next: File | null) {
    setFileError(null);
    if (!next) {
      setFile(null);
      return;
    }
    const problem = validateAttachmentFile(next);
    if (problem) {
      setFileError(problem);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (subject.trim().length < 4) {
      setError("Write a subject of at least 4 characters.");
      return;
    }
    if (body.trim().length < 10) {
      setError("Describe the issue in at least 10 characters.");
      return;
    }
    setBusy(true);
    let attachment: ClientAttachment | undefined;
    if (file) {
      const converted = await fileToAttachment(file);
      if (!converted.ok) {
        setBusy(false);
        setFileError(converted.message);
        return;
      }
      attachment = converted.attachment;
    }
    const result = await apiRequest<{ ok: boolean; id?: string; ticketCode?: string }>("/api/support/tickets", {
      method: "POST",
      body: { subject: subject.trim(), category, priority, body: body.trim(), ...(attachment ? { attachment } : {}) },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok || !result.data.id) {
      setError(result.ok ? "The ticket was created but its reference is missing. Check the ticket list." : result.message);
      return;
    }
    toast(`Ticket ${result.data.ticketCode || ""} created.`.trim(), "success");
    router.push(`/dashboard/support/${result.data.id}`);
    router.refresh();
  }

  return (
    <>
      <DashboardHeader
        title="Support"
        description="Open a ticket for account, payment, order, number, or refund questions. Replies, status changes, and attachments stay in one thread."
        actions={
          <button type="button" onClick={() => setShowForm((open) => !open)} className="btn btn-primary btn-sm">
            {showForm ? <X className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
            {showForm ? "Close form" : "New ticket"}
          </button>
        }
      />

      <div className={`grid gap-6 ${showForm ? "xl:grid-cols-[1fr_0.95fr]" : ""}`}>
        <div>
          <h2 className="mb-3 text-lg font-semibold tracking-tight text-ink">Your tickets</h2>
          {tickets.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-12 text-center">
              <span className="mb-4 grid size-12 place-items-center rounded-[14px] border border-line-strong bg-elevated/70 text-muted">
                <Headset className="size-5" aria-hidden="true" />
              </span>
              <p className="text-base font-semibold text-ink">No support tickets yet</p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">Use the form to describe your issue. Support will reply in the ticket thread.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((ticket) => (
                <Link key={ticket.id} href={`/dashboard/support/${ticket.id}`} className="card card-hover block p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{ticket.subject}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span className="font-mono">{ticket.ticket_code}</span>
                        <span>· {statusLabel(ticket.category)}</span>
                        <span>· {ticket.message_count} message{ticket.message_count === 1 ? "" : "s"}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`badge ${ticket.priority === "urgent" || ticket.priority === "high" ? "badge-danger" : "badge-neutral"}`}>{statusLabel(ticket.priority)} priority</span>
                      <StatusBadge status={ticket.status} />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
                    <span>Updated {formatDate(ticket.updated_at, true)}</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#b9b3ff]">Open thread <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" /></span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {showForm ? (
          <section className="card h-fit p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <MessageSquareText className="size-4 text-accent-2" aria-hidden="true" /> Create a new ticket
            </h2>
            <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
              {error ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{error}</p> : null}
              <div>
                <label htmlFor="ticket-subject" className="label">Subject</label>
                <input id="ticket-subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={120} className="input" placeholder="Short summary of the issue" required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ticket-category" className="label">Category</label>
                  <select id="ticket-category" value={category} onChange={(event) => setCategory(event.target.value)} className="select">
                    {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ticket-priority" className="label">Priority</label>
                  <select id="ticket-priority" value={priority} onChange={(event) => setPriority(event.target.value)} className="select">
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ticket-body" className="label">What happened?</label>
                <textarea id="ticket-body" value={body} onChange={(event) => setBody(event.target.value)} rows={5} maxLength={5000} className="textarea" placeholder="Include your order reference if the issue is about an order. Do not include passwords or card numbers." required />
              </div>
              <div>
                <label htmlFor="ticket-attachment" className="label">Attachment <span className="font-normal text-muted">(optional)</span></label>
                <input
                  ref={fileInputRef}
                  id="ticket-attachment"
                  type="file"
                  accept={ATTACHMENT_ACCEPT}
                  onChange={(event) => onFileChange(event.target.files?.[0] || null)}
                  className="block w-full cursor-pointer rounded-[12px] border border-line-strong bg-[#0a0e1b] text-sm text-muted file:me-3 file:cursor-pointer file:border-0 file:border-e file:border-line file:bg-white/[0.04] file:px-3.5 file:py-2.5 file:text-sm file:font-medium file:text-[#d7dcf2] hover:file:bg-white/[0.07]"
                />
                <p className="mt-1.5 text-xs text-muted">PNG, JPEG, WebP, PDF, or TXT · up to 2 MB.</p>
                {file ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-[#c3cbe0]">
                    <Paperclip className="size-3.5" aria-hidden="true" /> {file.name} ({formatBytes(file.size)})
                    <button type="button" onClick={() => onFileChange(null)} className="text-[#ff9baa] underline underline-offset-2">Remove</button>
                  </p>
                ) : null}
                {fileError ? <p className="mt-1.5 text-xs text-[#ff9baa]" role="alert">{fileError}</p> : null}
              </div>
              <p className="text-xs leading-relaxed text-muted">Never send your password, a full card number, or an authenticator code. Support never asks for them.</p>
              <button type="submit" disabled={busy} className="btn btn-primary w-full">
                {busy ? <Spinner /> : <Plus className="size-4" aria-hidden="true" />}
                {busy ? "Creating ticket…" : "Create ticket"}
              </button>
            </form>
          </section>
        ) : null}
      </div>
    </>
  );
}
