import type { Metadata } from "next";
import { Headset } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { listAdminTickets } from "@/lib/admin-data";
import { requirePageStaff } from "@/lib/auth";
import { formatDate, statusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Support" };

const STATUSES = ["all", "open", "in_progress", "waiting_customer", "resolved", "closed"];

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePageStaff("/admin/support");
  const params = await searchParams;
  const status = params.status && STATUSES.includes(params.status) ? params.status : "all";
  const { tickets, total } = listAdminTickets({ status, limit: 60 });
  const openCount = listAdminTickets({ status: "open", limit: 1 }).total;
  const inProgressCount = listAdminTickets({ status: "in_progress", limit: 1 }).total;

  return (
    <>
      <DashboardHeader
        title="Support tickets"
        description={`${openCount} open and ${inProgressCount} in-progress ticket${inProgressCount === 1 ? "" : "s"}. Open a ticket to read the conversation, reply, and change status or priority.`}
      />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter tickets by status">
        {STATUSES.map((item) => {
          const active = status === item;
          return (
            <Link
              key={item}
              href={item === "all" ? "/admin/support" : `/admin/support?status=${item}`}
              role="tab"
              aria-selected={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active ? "border-accent/45 bg-accent/15 text-ink" : "border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {statusLabel(item)}
            </Link>
          );
        })}
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={Headset}
          title={status === "all" ? "No support tickets yet" : `No ${statusLabel(status).toLowerCase()} tickets`}
          description="When a customer opens a ticket, it appears here for support staff and administrators."
          action={status !== "all" ? <Link href="/admin/support" className="btn btn-primary btn-sm">Show all tickets</Link> : undefined}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">Ticket</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Customer</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Category</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Priority</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Messages</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Updated</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="max-w-[260px] truncate font-medium text-ink">{ticket.subject}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted">{ticket.ticket_code}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="max-w-[170px] truncate text-[#d7dcf2]">{ticket.user_name}</p>
                        <p className="max-w-[190px] truncate text-xs text-muted">{ticket.user_email}</p>
                      </td>
                      <td className="px-5 py-4 text-[#c3cbe0]">{statusLabel(ticket.category)}</td>
                      <td className="px-5 py-4"><span className={`badge ${ticket.priority === "urgent" || ticket.priority === "high" ? "badge-danger" : "badge-neutral"}`}>{statusLabel(ticket.priority)}</span></td>
                      <td className="px-5 py-4"><StatusBadge status={ticket.status} /></td>
                      <td className="px-5 py-4 text-end text-[#c3cbe0]">{ticket.message_count}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(ticket.updated_at, true)}</td>
                      <td className="px-5 py-4 text-end"><Link href={`/admin/support/${ticket.id}`} className="btn btn-secondary btn-sm">Open</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">Showing {tickets.length} of {total} ticket{total === 1 ? "" : "s"}. Open tickets and recent activity are listed first.</p>
        </>
      )}
    </>
  );
}
