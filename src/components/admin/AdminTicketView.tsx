"use client";

import { ArrowLeft, MessageSquareText, Paperclip, Send, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBytes } from "@/lib/attachments-client";
import { apiRequest } from "@/lib/client-api";
import { formatDate, statusLabel } from "@/lib/format";
import type { TicketDetail } from "@/lib/support";

const STATUSES = ["open", "in_progress", "waiting_customer", "resolved", "closed"];
const PRIORITIES = ["low", "normal", "high", "urgent"];

export function AdminTicketView({ initialTicket, staffRole }: { initialTicket: TicketDetail; staffRole: string }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [ticket, setTicket] = useState(initialTicket);
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState<string>(initialTicket.status);
  const [priority, setPriority] = useState<string>(initialTicket.priority);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const trimmed = reply.trim();
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; ticket?: TicketDetail }>(`/api/admin/support/${ticket.id}`, {
      method: "POST",
      body: { status, priority, ...(trimmed ? { reply: trimmed } : {}) },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    if (result.data.ticket) {
      setTicket(result.data.ticket);
      setStatus(result.data.ticket.status);
      setPriority(result.data.ticket.priority);
    }
    setReply("");
    toast(trimmed ? "Reply sent to the customer." : "Ticket status and priority updated.", "success");
    router.refresh();
  }

  async function quickStatus(nextStatus: string) {
    setError(null);
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; ticket?: TicketDetail }>(`/api/admin/support/${ticket.id}`, {
      method: "POST",
      body: { status: nextStatus, priority },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    if (result.data.ticket) {
      setTicket(result.data.ticket);
      setStatus(result.data.ticket.status);
    }
    toast(`Ticket marked as ${statusLabel(nextStatus)}.`, "success");
    router.refresh();
  }

  return (
    <>
      <Link href="/admin/support" className="mb-4 inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
        <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> Back to tickets
      </Link>
      <DashboardHeader
        title={ticket.subject}
        description={`${ticket.ticketCode} · ${statusLabel(ticket.category)} · opened ${formatDate(ticket.createdAt, true)}`}
        actions={
          <>
            <span className={`badge ${ticket.priority === "urgent" || ticket.priority === "high" ? "badge-danger" : "badge-neutral"}`}>{statusLabel(ticket.priority)} priority</span>
            <StatusBadge status={ticket.status} />
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr] xl:items-start">
        <section className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><MessageSquareText className="size-4 text-accent-2" aria-hidden="true" /> Conversation</h2>
            <p className="mt-1 text-xs text-muted">{ticket.messages.length} message{ticket.messages.length === 1 ? "" : "s"} · last update {formatDate(ticket.updatedAt, true)}</p>
          </div>
          <ul className="space-y-4 p-5">
            {ticket.messages.map((message) => {
              const customer = message.senderRole === "customer";
              return (
                <li key={message.id} className={`flex ${customer ? "justify-start" : "justify-end"}`}>
                  <div className={`max-w-[92%] rounded-[16px] border p-4 sm:max-w-[84%] ${customer ? "border-line bg-white/[0.03]" : "border-accent/30 bg-accent/[0.10]"}`}>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-ink">{customer ? message.senderName : `${message.senderName} (staff)`}</span>
                      <span className={`badge ${customer ? "badge-neutral" : "badge-accent"}`}>{customer ? "Customer" : statusLabel(message.senderRole)}</span>
                      <span className="text-muted">· {formatDate(message.createdAt, true)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#dbe1f3]">{message.body}</p>
                    {message.attachments.length > 0 ? (
                      <ul className="mt-3 space-y-2">
                        {message.attachments.map((attachment) => (
                          <li key={attachment.id}>
                            <a href={`/api/attachments/${attachment.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-[10px] border border-line-strong bg-[#080b14]/60 px-3 py-2 text-xs font-medium text-[#c9d2ff] transition hover:border-accent/40 hover:text-ink">
                              <Paperclip className="size-3.5" aria-hidden="true" /> {attachment.filename} <span className="text-muted">({formatBytes(attachment.sizeBytes)})</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <form onSubmit={submit} className="space-y-3 border-t border-line bg-white/[0.015] p-5" noValidate>
            <label htmlFor="admin-reply" className="label mb-0">Reply to customer</label>
            <textarea id="admin-reply" value={reply} onChange={(event) => setReply(event.target.value)} rows={5} maxLength={5000} className="textarea" placeholder="Write a reply. If you leave this empty, only the status and priority are updated." />
            {error ? <p className="text-xs text-[#ff9baa]" role="alert">{error}</p> : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="admin-ticket-status" className="label">Status</label>
                <select id="admin-ticket-status" value={status} onChange={(event) => setStatus(event.target.value)} className="select">
                  {STATUSES.map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="admin-ticket-priority" className="label">Priority</label>
                <select id="admin-ticket-priority" value={priority} onChange={(event) => setPriority(event.target.value)} className="select">
                  {PRIORITIES.map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" disabled={busy} className="btn btn-primary">
                {busy ? <Spinner /> : reply.trim() ? <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
                {busy ? "Saving…" : reply.trim() ? "Send reply and apply status" : "Update status and priority"}
              </button>
              <span className="text-xs text-muted">Staff replies are text-only. Ask the customer to attach a file in a reply if needed.</span>
            </div>
          </form>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Customer and ticket</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Customer</dt><dd className="mt-1 font-medium text-ink">{ticket.customerName}</dd><dd className="break-all text-xs text-muted">{ticket.customerEmail}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Reference</dt><dd className="font-mono text-xs text-ink">{ticket.ticketCode}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Category</dt><dd className="text-[#d7dcf2]">{statusLabel(ticket.category)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Opened</dt><dd className="text-end text-[#d7dcf2]">{formatDate(ticket.createdAt, true)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Last update</dt><dd className="text-end text-[#d7dcf2]">{formatDate(ticket.updatedAt, true)}</dd></div>
            </dl>
            <Link href={`/admin/users?q=${encodeURIComponent(ticket.customerEmail)}`} className="mt-4 inline-block text-xs font-medium text-accent-2 hover:underline">Find customer in Users</Link>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Quick status</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">Use these when no reply is needed. The customer is notified when the status changes.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => void quickStatus("in_progress")} disabled={busy || ticket.status === "in_progress"} className="btn btn-secondary btn-sm">In progress</button>
              <button type="button" onClick={() => void quickStatus("waiting_customer")} disabled={busy || ticket.status === "waiting_customer"} className="btn btn-secondary btn-sm">Waiting for customer</button>
              <button type="button" onClick={() => void quickStatus("resolved")} disabled={busy || ticket.status === "resolved"} className="btn btn-secondary btn-sm">Resolved</button>
              <button type="button" onClick={() => void quickStatus("closed")} disabled={busy || ticket.status === "closed"} className="btn btn-secondary btn-sm">Closed</button>
            </div>
          </section>

          <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-accent-2" aria-hidden="true" />
            Signed in as {staffRole === "admin" ? "administrator" : "support staff"}. Replies and ticket changes are shown to the customer and recorded in the audit log.
          </div>
        </div>
      </div>
    </>
  );
}
