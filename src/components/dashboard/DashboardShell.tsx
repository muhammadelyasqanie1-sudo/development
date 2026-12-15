"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ChevronRight,
  CircleUserRound,
  Globe2,
  Headset,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PhoneCall,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { useAuth, useI18n, useToast } from "@/components/providers";
import { apiRequest } from "@/lib/client-api";
import { cn, formatMoney } from "@/lib/format";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; badge?: number };
type NavGroup = { label: string; items: NavItem[] };

export function DashboardShell({
  user,
  balanceMinor,
  unread,
  children,
}: {
  user: { name: string; email: string; role: string; emailVerified: boolean };
  balanceMinor: number;
  unread: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { csrfToken, setAuth } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const groups: NavGroup[] = [
    {
      label: t("dashboard", "overview"),
      items: [
        { href: "/dashboard", label: t("dashboard", "overview"), icon: LayoutDashboard, exact: true },
        { href: "/dashboard/orders", label: t("dashboard", "myOrders"), icon: ReceiptText },
        { href: "/dashboard/active", label: t("dashboard", "activeNumbers"), icon: PhoneCall },
        { href: "/marketplace", label: t("dashboard", "marketplace"), icon: Store },
      ],
    },
    {
      label: t("dashboard", "money"),
      items: [
        { href: "/dashboard/wallet", label: t("dashboard", "wallet"), icon: Wallet },
        { href: "/dashboard/transactions", label: t("dashboard", "transactions"), icon: ListChecks },
        { href: "/dashboard/referrals", label: t("dashboard", "referrals"), icon: Sparkles },
      ],
    },
    {
      label: t("dashboard", "account"),
      items: [
        { href: "/dashboard/notifications", label: t("dashboard", "notifications"), icon: Bell, badge: unread },
        { href: "/dashboard/support", label: t("dashboard", "support"), icon: Headset },
        { href: "/dashboard/profile", label: t("dashboard", "profile"), icon: UserRound },
        { href: "/dashboard/security", label: t("dashboard", "security"), icon: ShieldCheck },
        { href: "/dashboard/settings", label: t("dashboard", "settings"), icon: Settings },
      ],
    },
  ];

  if (user.role === "admin" || user.role === "support") {
    groups.push({
      label: t("dashboard", "staff"),
      items: [{ href: "/admin", label: t("dashboard", "adminPanel"), icon: CircleUserRound }],
    });
  }

  function isActive(item: NavItem) {
    if (item.href === "/marketplace") return pathname === "/marketplace";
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
          toast(t("dashboard", "youAreSignedOut"), "info");
    router.push("/");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
        <Logo />
        <button type="button" onClick={() => setMobileOpen(false)} className="btn btn-ghost btn-icon lg:hidden" aria-label={t("dashboard", "closeMenu")}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="border-b border-line p-4">
        <div className="rounded-[14px] border border-accent/25 bg-[linear-gradient(135deg,rgba(101,88,245,0.18),rgba(22,200,232,0.06))] p-4">
          <p className="text-[0.68rem] uppercase tracking-[0.12em] text-muted">{t("dashboard", "walletBalance")}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{formatMoney(balanceMinor)}</p>
          <div className="mt-3 flex gap-2">
            <Link href="/dashboard/wallet" onClick={() => setMobileOpen(false)} className="btn btn-primary btn-sm flex-1">{t("dashboard", "addFunds")}</Link>
            <Link href="/dashboard/transactions" onClick={() => setMobileOpen(false)} className="btn btn-secondary btn-sm">{t("dashboard", "ledger")}</Link>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="px-3 pb-2 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-muted">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-sm font-medium transition",
                        active
                          ? "bg-accent/15 text-ink shadow-[inset_0_0_0_1px_rgba(101,88,245,0.28)]"
                          : "text-[#aab4cb] hover:bg-white/[0.04] hover:text-ink",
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
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-gradient-to-br from-accent to-accent-2 text-xs font-bold text-white">
            {initials || "U"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
        </div>
        <button type="button" onClick={() => void logout()} disabled={signingOut} className="btn btn-ghost btn-sm mt-3 w-full justify-start text-[#ff9baa]">
          <LogOut className="size-4" aria-hidden="true" /> {signingOut ? t("dashboard", "signingOut") : t("dashboard", "signOut")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#080b14]">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-[270px] border-e border-line bg-[#0a0e1b]/95 lg:block">{sidebar}</aside>

      <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-[#080b14]/90 px-4 backdrop-blur-xl lg:hidden">
        <button type="button" onClick={() => setMobileOpen(true)} className="btn btn-secondary btn-icon" aria-label={t("dashboard", "openMenu")} aria-expanded={mobileOpen}>
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Globe2 className="size-4 text-accent-2" aria-hidden="true" /> {t("dashboard", "dashboard")}
        </Link>
        <Link href="/dashboard/wallet" className="btn btn-secondary btn-sm">{formatMoney(balanceMinor)}</Link>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.button
              type="button"
              aria-label={t("dashboard", "closeMenu")}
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
              className="fixed inset-y-0 start-0 z-[70] w-[86vw] max-w-[300px] border-e border-line bg-[#0b1020] shadow-2xl lg:hidden"
              aria-label="Dashboard menu"
            >
              {sidebar}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:ps-[270px]">
        <main className="mx-auto w-full max-w-[1240px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">{children}</main>
      </div>
    </div>
  );
}

export function DashboardHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumb?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumb ? (
          <Link href={breadcrumb.href} className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink">
            <ChevronRight className="size-3 rotate-180 rtl:rotate-0" aria-hidden="true" /> {breadcrumb.label}
          </Link>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.8rem]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
