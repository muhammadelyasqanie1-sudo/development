"use client";

import { AlertTriangle, ArrowRight, Bell, CheckCheck, CheckCircle2, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/format";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  type: string;
  link: string | null;
  read_at: number | null;
  created_at: number;
};

function ToneIcon({ type }: { type: string }) {
  if (type === "success") return <CheckCircle2 className="size-4 text-success" aria-hidden="true" />;
  if (type === "danger" || type === "warning") return <AlertTriangle className="size-4 text-warning" aria-hidden="true" />;
  return <Info className="size-4 text-accent-2" aria-hidden="true" />;
}

export function NotificationsPanel({ initial }: { initial: NotificationItem[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const unread = items.filter((item) => !item.read_at).length;

  async function markRead(id?: string) {
    setBusy(id || "all");
    const result = await apiRequest<{ ok: boolean }>("/api/notifications", {
      method: "POST",
      body: id ? { id } : { all: true },
      csrfToken,
    });
    setBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    const now = Date.now();
    setItems((current) => current.map((item) => (id ? (item.id === id ? { ...item, read_at: item.read_at || now } : item) : { ...item, read_at: item.read_at || now })));
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-14 text-center">
        <span className="mb-4 grid size-12 place-items-center rounded-[14px] border border-line-strong bg-elevated/70 text-muted">
          <Bell className="size-5" aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold text-ink">No notifications yet</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Order status changes, provider messages, refund decisions, support replies, and wallet credits will appear here.
        </p>
      </div>
    );
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">{unread}</span> unread of {items.length} notification{items.length === 1 ? "" : "s"}
        </p>
        <button type="button" onClick={() => void markRead()} disabled={busy !== null || unread === 0} className="btn btn-secondary btn-sm">
          {busy === "all" ? <Spinner /> : <CheckCheck className="size-3.5" aria-hidden="true" />}
          Mark all as read
        </button>
      </div>
      <ul className="divide-y divide-line">
        {items.map((item) => {
          const unreadItem = !item.read_at;
          return (
            <li key={item.id} className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-start ${unreadItem ? "bg-accent/[0.045]" : ""}`}>
              <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-[11px] border ${unreadItem ? "border-accent/30 bg-accent/10" : "border-line bg-white/[0.02]"}`}>
                <ToneIcon type={item.type} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink">{item.title}</p>
                  {unreadItem ? <span className="size-1.5 rounded-full bg-accent-2" aria-label="Unread" /> : null}
                  <span className="text-xs text-muted">· {formatDate(item.created_at, true)}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {item.link ? (
                    <Link href={item.link} className="btn btn-secondary btn-sm" onClick={() => { if (unreadItem) void markRead(item.id); }}>
                      Open <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  ) : null}
                  {unreadItem ? (
                    <button type="button" onClick={() => void markRead(item.id)} disabled={busy !== null} className="btn btn-ghost btn-sm">
                      {busy === item.id ? <Spinner /> : null} Mark as read
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
