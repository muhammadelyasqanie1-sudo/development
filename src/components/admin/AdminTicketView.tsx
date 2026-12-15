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
      <DashboardHeader title={ticket.subject} description={`${ticket.ticketCode} · ${statusLabel(ticket.category)} · opened ${formatDate(ticket.createdAt, true)}`} actions={<><span className={`badge ${ticket.priority === "urgent" || ticket.priority === "high" ? "badge-danger" : "badge-neutral"}`}>{statusLabel(ticket.priority)} priority</span><StatusBadge status={ticket.status} /></>} />
    </>
  );
}
