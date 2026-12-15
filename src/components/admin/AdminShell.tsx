"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CircleUserRound,
  CreditCard,
  FileText,
  Globe2,
  Headset,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { useAuth, useI18n, useToast } from "@/components/providers";
import { apiRequest } from "@/lib/client-api";
import { cn } from "@/lib/format";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; badge?: number; adminOnly?: boolean };
type NavGroup = { label: string; items: NavItem[] };

export function AdminShell({
  user,
  pendingRefunds,
  openTickets,
  pendingReviews,
  children,
}: {
  user: { name: string; email: string; role: string };
  pendingRefunds: number;
  openTickets: number;
  pendingReviews: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { csrfToken, setAuth } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isAdmin = user.role === "admin";

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const groups: NavGroup[] = [
    {
      label: t("admin", "operations"),
      items: [
        { href: "/admin", label: t("admin", "overview"), icon: LayoutDashboard, exact: true, adminOnly: true },
        { href: "/admin/orders", label: t("admin", "orders"), icon: ReceiptText, adminOnly: true },
        { href: "/admin/payments", label: t("admin", "paymentsRefunds"), icon: CreditCard, badge: pendingRefunds, adminOnly: true },
        { href: "/admin/ledger", label: t("admin", "walletLedger"), icon: ListChecks, adminOnly: true },
        { href: "/admin/support", label: t("admin", "supportTickets"), icon: Headset, badge: openTickets },
      ],
    },
    {
      label: t("admin", "manage"),
      items: [
        { href: "/admin/inventory", label: t("admin", "offersStock"), icon: Package, adminOnly: true },
        { href: "/admin/catalog", label: t("admin", "countriesServices"), icon: Globe2, adminOnly: true },
        { href: "/admin/content", label: t("admin", "contentReviews"), icon: FileText, badge: pendingReviews, adminOnly: true },
        { href: "/admin/users", label: t("admin", "users"), icon: Users, adminOnly: true },
        { href: "/admin/settings", label: t("admin", "settingsProviders"), icon: Settings, adminOnly: true },
        { href: "/admin/audit", label: t("admin", "auditLog"), icon: ScrollText, adminOnly: true },
      ],
    },
  ];

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  async function logout() {
    setSigningOut(true);
    const result = await apiRequest<{ ok: boolean }>("/api/auth/logout", { method: "POST", csrfToken });
    setSigningOut(false);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    setAuth({ user: null, csrfToken: null });
    router.push("/");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="rounded-full border border-accent/35 bg-accent/15 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#c9c4ff]">{t("admin", "admin")}</span>
        </div>
        <button type="button" onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-icon lg:hidden" aria-label={t("admin", "closeAdminMenu")}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center gap-3 rounded-[12px] border border-line bg-white/[0.025] p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-accent to-accent-2 text-xs font-bold text-white">{initials || "A"}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs capitalize text-muted">{user.role === "admin" ? t("admin", "administrator") : t("admin", "supportStaff")}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {groups.map((group) => {
          const items = group.items.filter((item) => isAdmin || !item.adminOnly);
          if (items.length === 0) return null;
          return (
            <div key={group.label} className="mb-5">
              <p className="px-3 pb-2 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted">{group.label}</p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-sm font-medium transition",
                          active ? "bg-accent/15 text-ink shadow-[inset_0_0_0_1px_rgba(101,88,245,0.28)]" : "text-[#aab4cb] hover:bg-white/[0.04] hover:text-ink",
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <item.icon className={cn("size-4 shrink-0", active ? "text-accent-2" : "text-muted")} aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        {item.badge && item.badge > 0 ? (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-white">{item.badge > 99 ? "99+" : item.badge}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {!isAdmin ? (
          <p className="mx-3 rounded-[12px] border border-line bg-white/[0.02] p-3 text-xs leading-relaxed text-muted">
            {t("admin", "supportStaffNote")}
          </p>
        ) : null}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-line p-4">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="btn btn-secondary btn-sm w-full justify-start">
          <CircleUserRound className="size-4" aria-hidden="true" /> {t("admin", "customerDashboard")}
        </Link>
        <button type="button" onClick={() => void logout()} disabled={signingOut} className="btn btn-ghost btn-sm w-full justify-start text-[#ff9baa]">
          <LogOut className="size-4" aria-hidden="true" /> {signingOut ? t("admin", "signingOut") : t("dash", "signOut")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#080b14]">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-[278px] border-e border-line bg-[#0a0e1b]/95 lg:block">{sidebar}</aside>

      <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-[#080b14]/90 px-4 backdrop-blur-xl lg:hidden">
        <button type="button" onClick={() => setMobileOpen(true)} className="btn btn-secondary btn-icon" aria-label={t("admin", "openAdminMenu")} aria-expanded={mobileOpen}>
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2 text-sm font-semibold text-ink"><ShieldCheck className="size-4 text-accent-2" aria-hidden="true" /> {t("admin", "adminPanel")}</span>
        <Link href="/dashboard" className="btn btn-secondary btn-sm">{t("dashboard", "dashboard")}</Link>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.button
              type="button"
              aria-label={t("admin", "closeAdminMenu")}
              className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
              className="fixed inset-y-0 start-0 z-[70] w-[86vw] max-w-[310px] border-e border-line bg-[#0b1020] shadow-2xl lg:hidden"
              aria-label={t("admin", "adminMenu")}
            >
              {sidebar}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:ps-[278px]">
        <main className="mx-auto w-full max-w-[1320px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
