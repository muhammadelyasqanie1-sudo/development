import type { Metadata } from "next";
import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { EmptyState } from "@/components/EmptyState";
import { listAdminUsers } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Admin Users" };

const ROLES = ["all", "customer", "support", "admin"];
const PAGE_SIZE = 20;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  await requirePageAdmin("/admin/users");
  const params = await searchParams;
  const role = params.role && ROLES.includes(params.role) ? params.role : "all";
  const q = (params.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const { users, total } = listAdminUsers({ q, role: role === "all" ? undefined : role, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(nextRole: string, nextPage = 1, nextQ = q) {
    const qs = new URLSearchParams();
    if (nextRole !== "all") qs.set("role", nextRole);
    if (nextQ) qs.set("q", nextQ);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const query = qs.toString();
    return `/admin/users${query ? `?${query}` : ""}`;
  }

  return (
    <>
      <DashboardHeader
        title="Users"
        description="Customer and staff accounts. Open a user to change role or status, verify email, adjust the wallet with an audit reason, and review their ledger."
      />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter users by role">
        {ROLES.map((item) => {
          const active = role === item;
          return (
            <Link
              key={item}
              href={href(item)}
              role="tab"
              aria-selected={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                active ? "border-accent/45 bg-accent/15 text-ink" : "border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {item === "all" ? "All roles" : item}
            </Link>
          );
        })}
      </div>

      <form action="/admin/users" method="get" className="mb-5 flex flex-col gap-2 sm:flex-row" role="search">
        {role !== "all" ? <input type="hidden" name="role" value={role} /> : null}
        <label htmlFor="user-search" className="sr-only">Search users</label>
        <input id="user-search" name="q" defaultValue={q} className="input max-w-md" placeholder="Name, email, referral code, or user ID…" maxLength={80} />
        <button type="submit" className="btn btn-primary sm:px-6">Search</button>
        {q ? <Link href={href(role, 1, "")} className="btn btn-secondary">Clear</Link> : null}
      </form>

      {users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users match these filters"
          description="Try a different role or clear the search."
          action={<Link href="/admin/users" className="btn btn-primary btn-sm">Show all users</Link>}
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-line text-[0.68rem] uppercase tracking-[0.1em] text-muted">
                    <th className="px-5 py-3.5 text-start font-semibold">User</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Role</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Status</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Email</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Wallet</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Orders</th>
                    <th className="px-5 py-3.5 text-start font-semibold">Joined</th>
                    <th className="px-5 py-3.5 text-end font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-line/70 last:border-0 hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="max-w-[200px] truncate font-medium text-ink">{user.name}</p>
                        <p className="mt-0.5 font-mono text-[0.68rem] text-muted">{user.id}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`badge ${user.role === "admin" ? "badge-accent" : user.role === "support" ? "badge-success" : "badge-neutral"} capitalize`}>{user.role}</span>
                        {Number(user.twofa_enabled) === 1 ? <p className="mt-1 text-[0.68rem] text-muted">2FA on</p> : null}
                      </td>
                      <td className="px-5 py-4"><span className={`badge ${user.status === "active" ? "badge-success" : "badge-danger"} capitalize`}>{user.status}</span></td>
                      <td className="px-5 py-4"><p className="max-w-[190px] truncate text-xs text-[#c3cbe0]">{user.email}</p><p className="mt-0.5 text-[0.68rem] text-muted">{user.email_verified_at ? "Verified" : "Not verified"}</p></td>
                      <td className="whitespace-nowrap px-5 py-4 text-end font-semibold text-ink">{formatMoney(user.balance_minor)}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-end text-[#c3cbe0]">{user.order_count}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDate(user.created_at)}</td>
                      <td className="px-5 py-4 text-end">
                        <Link href={`/admin/users/${user.id}`} className="btn btn-secondary btn-sm">Manage <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" /></Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
            <p>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} user{total === 1 ? "" : "s"}{q ? ` for “${q}”` : ""}</p>
            {totalPages > 1 ? (
              <div className="flex items-center gap-2">
                {page > 1 ? <Link href={href(role, page - 1)} className="btn btn-secondary btn-sm">Previous</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Previous</span>}
                <span>Page {page} of {totalPages}</span>
                {page < totalPages ? <Link href={href(role, page + 1)} className="btn btn-secondary btn-sm">Next</Link> : <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next</span>}
              </div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
