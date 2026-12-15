import type { Metadata } from "next";
import { ArrowLeft, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserAdminPanel } from "@/components/admin/UserAdminPanel";
import { WalletAdjustForm } from "@/components/admin/WalletAdjustForm";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { countUserOrdersByStatus, listUserOrders } from "@/lib/account-data";
import { requirePageAdmin } from "@/lib/auth";
import { getUserById } from "@/lib/users";
import { formatDate, formatMoney, statusLabel } from "@/lib/format";
import { getWalletBalance, listWalletTransactions } from "@/lib/wallet";

export const metadata: Metadata = { title: "Admin User Detail" };

const TX_LABELS: Record<string, string> = {
  deposit: "Card deposit",
  purchase: "Order purchase",
  refund: "Refund",
  referral_reward: "Referral reward",
  adjustment: "Admin adjustment",
};

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageAdmin("/admin/users");
  const { id } = await params;
  const user = getUserById(id);
  if (!user) notFound();

  const balance = getWalletBalance(user.id);
  const counts = countUserOrdersByStatus(user.id);
  const { orders } = listUserOrders(user.id, { limit: 6 });
  const transactions = listWalletTransactions(user.id, 8);

  return (
    <>
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
        <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> Back to users
      </Link>
      <DashboardHeader
        title={user.name}
        description={`${user.email} · joined ${formatDate(user.created_at)} · user ID ${user.id}`}
        actions={
          <>
            <span className={`badge capitalize ${user.role === "admin" ? "badge-accent" : user.role === "support" ? "badge-success" : "badge-neutral"}`}>{user.role}</span>
            <span className={`badge capitalize ${user.status === "active" ? "badge-success" : "badge-danger"}`}>{user.status}</span>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Wallet balance</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{formatMoney(balance)}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Total orders</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{counts.all || 0}</p>
              <p className="mt-1 text-xs text-muted">{counts.active || 0} active · {counts.completed || 0} completed</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted">Security</p>
              <p className="mt-2 text-sm font-semibold text-ink">{user.email_verified_at ? "Email verified" : "Email not verified"}</p>
              <p className="mt-1 text-xs text-muted">{Number(user.twofa_enabled) === 1 ? "2FA enabled" : "2FA off"}</p>
            </div>
          </div>

          <section className="card p-5">
            <h2 className="text-base font-semibold text-ink">Account details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Email</dt><dd className="mt-1 break-all text-[#d7dcf2]">{user.email}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Referral code</dt><dd className="mt-1 font-mono text-[#d7dcf2]">{user.referral_code}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Referred by</dt><dd className="mt-1 font-mono text-xs text-[#d7dcf2]">{user.referred_by || "—"}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Email verified</dt><dd className="mt-1 text-[#d7dcf2]">{formatDate(user.email_verified_at, true)}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Last updated</dt><dd className="mt-1 text-[#d7dcf2]">{formatDate(user.updated_at, true)}</dd></div>
              <div><dt className="text-xs uppercase tracking-[0.08em] text-muted">Locale</dt><dd className="mt-1 text-[#d7dcf2]">{user.locale}</dd></div>
            </dl>
          </section>

          <WalletAdjustForm userId={user.id} balanceMinor={balance} />

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Recent orders</h2>
              <Link href={`/admin/orders?q=${encodeURIComponent(user.email)}`} className="text-xs font-medium text-[#b9b3ff] hover:text-accent-2">All orders for this user</Link>
            </div>
            {orders.length === 0 ? (
              <div className="card p-6 text-sm text-muted">This user has not placed any orders yet.</div>
            ) : (
              <OrdersTable orders={orders} hrefBase="/admin/orders" />
            )}
          </section>
        </div>

        <div className="space-y-6">
          <UserAdminPanel userId={user.id} name={user.name} role={user.role} status={user.status} emailVerified={Boolean(user.email_verified_at)} isSelf={user.id === session.id} />

          <section className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">Recent wallet activity</h2>
              <Link href={`/admin/ledger?q=${encodeURIComponent(user.email)}`} className="text-xs font-medium text-[#b9b3ff] hover:text-accent-2">Full ledger</Link>
            </div>
            {transactions.length === 0 ? (
              <p className="mt-3 text-xs text-muted">No wallet transactions for this user.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {transactions.map((tx) => {
                  const credit = String(tx.direction) === "credit";
                  return (
                    <li key={String(tx.id)} className="flex items-start justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${credit ? "bg-success/12 text-success" : "bg-danger/12 text-danger"}`}>
                          {credit ? <ArrowDownLeft className="size-3.5" aria-hidden="true" /> : <ArrowUpRight className="size-3.5" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#d7dcf2]">{TX_LABELS[String(tx.type)] || statusLabel(String(tx.type))}</p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{String(tx.description)}</p>
                          <p className="mt-0.5 text-[0.65rem] text-muted">{formatDate(Number(tx.created_at), true)}</p>
                        </div>
                      </div>
                      <p className={`shrink-0 text-xs font-semibold ${credit ? "text-success" : "text-[#ff9baa]"}`}>
                        {credit ? "+" : "−"}{formatMoney(Number(tx.amount_minor), String(tx.currency || "USD"))}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
