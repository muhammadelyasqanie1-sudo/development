import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { listAuditLogs } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Audit Log" };

const PAGE_SIZE = 40;

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requirePageAdmin("/admin/audit");
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const { rows, total } = listAuditLogs({ q, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(nextPage: number) {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const query = qs.toString();
    return `/admin/audit${query ? `?${query}` : ""}`;
  }

  return (
    <>
      <DashboardHeader
        title="Audit log"
        description="A record of staff and system actions: logins, password changes, profile edits, order and refund decisions, wallet adjustments, catalog edits, settings changes, and support replies."
      />

      <form action="/admin/audit" method="get" className="mb-5 flex flex-col gap-2 sm:flex-row" role="search">
        <label htmlFor="audit-search" className="sr-only">Search audit log</label>
        <input id="audit-search" name="q" defaultValue={q} className="input max-w-md" placeholder="Action, entity type, entity ID, or actor name/email…" maxLength={80} />
        <button type="submit" className="btn btn-primary sm:px-6">Search</button>
        {q ? <Link href="/admin/audit" className="btn btn-secondary">Clear</Link> : null}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={q ? "No audit entries match your search" : "No audit entries recorded yet"}
          description={q ? "Try a shorter action name such as refund, or search by the staff email address." : "Actions performed by you and other staff will be listed here with actor, entity, IP address, and time."}
          action={q ? <Link href="/admin/audit" className="btn btn-primary btn-sm">Clear search</Link> : undefined}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">Time</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Actor</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Action</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Entity</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Details</th>
                    <th className="px-5 py-3.5 text-start font-semibold">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-line/70 align-top last:border-0 hover:bg-white/[0.02]">
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">{formatDate(row.created_at, true)}</td>
                      <td className="px-5 py-3.5">
                        {row.actor_name || row.actor_email ? (
                          <>
                            <p className="max-w-[160px] truncate text-[#d7dcf2]">{row.actor_name || row.actor_email}</p>
                            <p className="max-w-[180px] truncate text-xs text-muted">{row.actor_email || "—"} · {row.actor_role || "system"}</p>
                          </>
                        ) : (
                          <span className="text-xs text-muted">System / unknown</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5"><span className="rounded-[7px] border border-line bg-white/[0.03] px-2 py-1 font-mono text-[0.7rem] text-[#c9d2ff]">{row.action}</span></td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs text-[#d7dcf2]">{row.entity_type}</p>
                        <p className="max-w-[190px] break-all font-mono text-[0.66rem] text-muted">{row.entity_id || "—"}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {row.metadata_json && row.metadata_json !== "{}" ? (
                          <p className="max-w-[260px] break-words font-mono text-[0.66rem] leading-relaxed text-muted" title={row.metadata_json}>{row.metadata_json.replace(/^\{|\}$/g, "").replace(/","/g, "\", \"")}</p>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-[0.68rem] text-muted">{row.ip || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
            <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} entr{total === 1 ? "y" : "ies"}</p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                {page > 1 ? <Link href={href(page - 1)} className="btn btn-secondary btn-sm">Previous</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Previous</span>}
                <span>Page {page} of {totalPages}</span>
                {page < totalPages ? <Link href={href(page + 1)} className="btn btn-secondary btn-sm">Next</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next</span>}
              </div>
            ) : null}
          </div>
        </>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted">Audit entries are written by the API for authenticated actions. They are not editable from the admin panel.</p>
    </>
  );
}
