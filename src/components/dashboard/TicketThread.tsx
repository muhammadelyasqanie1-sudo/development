"use client";

import { ChevronRight, MessageSquareText, Paperclip, Send, X } from "lucide-react";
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
import type { TicketDetail } from "@/lib/support";

export function TicketThread({ initialTicket }: { initialTicket: TicketDetail }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [ticket, setTicket] = useState(initialTicket);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const closed = ticket.status === "closed";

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
    if (body.trim().length === 0) {
      setError("Write a message before sending.");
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
    const result = await apiRequest<{ ok: boolean; ticket?: TicketDetail }>(`/api/support/tickets/${ticket.id}/messages`, {
      method: "POST",
      body: { body: body.trim(), ...(attachment ? { attachment } : {}) },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.data.ticket) setTicket(result.data.ticket);
    setBody("");
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast("Reply sent.", "success");
    router.refresh();
  }

  const replyAs = ticket.messages[ticket.messages.length - 1]?.senderRole;

  return (
    <>
      <DashboardHeader
        title={ticket.subject}
        description={`${ticket.ticketCode} · ${statusLabel(ticket.category)} · opened ${formatDate(ticket.createdAt, true)}`}
        breadcrumb={{ href: "/dashboard/support", label: "Support" }}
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
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <MessageSquareText className="size-4 text-accent-2" aria-hidden="true" /> Conversation
            </h2>
            <p className="mt-1 text-xs text-muted">{ticket.messages.length} message{ticket.messages.length === 1 ? "" : "s"} · last update {formatDate(ticket.updatedAt, true)}</p>
          </div>

          <ul className="space-y-4 p-5">
            {ticket.messages.map((message) => {
              const mine = message.senderRole === "customer";
              return (
                <li key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[92%] rounded-[16px] border p-4 sm:max-w-[82%] ${mine ? "border-accent/30 bg-accent/[0.10]" : "border-line bg-white/[0.03]"}`}>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-ink">{mine ? "You" : message.senderName}</span>
                      {!mine ? <span className="badge badge-accent">{statusLabel(message.senderRole)}</span> : null}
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

          <div className="border-t border-line bg-white/[0.015] p-5">
            {closed ? (
              <div className="rounded-[14px] border border-line bg-white/[0.025] p-4 text-sm leading-relaxed text-muted">
                This ticket is closed. Open a new ticket if you need more help.{" "}
                <Link href="/dashboard/support?new=1" className="font-medium text-accent-2 hover:underline">New ticket</Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3" noValidate>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="ticket-reply" className="label mb-0">Reply to support</label>
                  {replyAs && replyAs !== "customer" ? <span className="text-[0.68rem] text-muted">Support replied last · your reply moves the ticket back to Open</span> : null}
                </div>
                <textarea id="ticket-reply" value={body} onChange={(event) => setBody(event.target.value)} rows={4} maxLength={5000} className="textarea" placeholder="Write your reply. Do not include passwords, card numbers, or authenticator codes." required />
                {error ? <p className="text-xs text-[#ff9baa]" role="alert">{error}</p> : null}
                <div>
                  <label htmlFor="reply-attachment" className="label">Attachment <span className="font-normal text-muted">(optional)</span></label>
                  <input
                    ref={fileInputRef}
                    id="reply-attachment"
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
                <button type="submit" disabled={busy} className="btn btn-primary">
                  {busy ? <Spinner /> : <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
                  {busy ? "Sending reply…" : "Send reply"}
                </button>
              </form>
            )}
          </div>
        </section>

        <aside className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Ticket details</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">Reference</dt><dd className="font-mono text-xs text-ink">{ticket.ticketCode}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Category</dt><dd className="text-[#d7dcf2]">{statusLabel(ticket.category)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Priority</dt><dd className="text-[#d7dcf2]">{statusLabel(ticket.priority)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd><StatusBadge status={ticket.status} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Opened</dt><dd className="text-end text-[#d7dcf2]">{formatDate(ticket.createdAt, true)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Last update</dt><dd className="text-end text-[#d7dcf2]">{formatDate(ticket.updatedAt, true)}</dd></div>
          </dl>
          <div className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-muted">
            Our team replies in this thread. You will get a notification when support answers. Never send passwords, full card numbers, or authenticator codes.
          </div>
          <Link href="/dashboard/support" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9b3ff] hover:text-accent-2">
            <ChevronRight className="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" /> Back to all tickets
          </Link>
          {file ? (
            <button type="button" onClick={() => onFileChange(null)} className="sr-only" aria-label="Clear attachment">
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </aside>
      </div>
    </>
  );
}
