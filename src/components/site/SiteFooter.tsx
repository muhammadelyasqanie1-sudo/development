"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useI18n } from "@/components/providers";

const columns = [
  { heading: "product", links: [{ label: "Marketplace", href: "/marketplace" }, { label: "Countries", href: "/countries" }, { label: "Services", href: "/services" }, { label: "Pricing", href: "/pricing" }] },
  { heading: "company", links: [{ label: "How It Works", href: "/how-it-works" }, { label: "FAQ", href: "/faq" }, { label: "Contact", href: "/contact" }, { label: "Dashboard", href: "/dashboard" }] },
  { heading: "legal", links: [{ label: "Terms of Service", href: "/legal/terms" }, { label: "Privacy Policy", href: "/legal/privacy-policy" }, { label: "Refund Policy", href: "/legal/refund-policy" }, { label: "Acceptable Use Policy", href: "/legal/acceptable-use-policy" }] },
];

export function SiteFooter({ siteName, supportEmail }: { siteName: string; supportEmail: string }) {
  const { t } = useI18n();
  return (
    <footer className="relative mt-auto border-t border-line bg-[#070a12]/80">
      <div className="container-page py-14 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div><Logo /><p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{t("footer", "tagline")}</p>{supportEmail ? <p className="mt-4 text-sm text-muted"><span className="text-[#c3cbe0]">Email:</span> <a className="text-accent-2 hover:underline" href={`mailto:${supportEmail}`}>{supportEmail}</a></p> : null}</div>
          {columns.map((column) => (<div key={column.heading}><h2 className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#8e99b0]">{t("footer", column.heading)}</h2><ul className="mt-4 space-y-2.5">{column.links.map((link) => (<li key={link.href}><Link href={link.href} className="text-sm text-[#aeb8ce] transition hover:text-ink">{link.label}</Link></li>))}</ul></div>))}
        </div>
        <div className="mt-12 rounded-[14px] border border-line bg-white/[0.02] p-4 text-xs leading-relaxed text-[#7f8aa3]">{t("footer", "disclaimer")}</div>
        <div className="mt-7 flex flex-col gap-3 border-t border-line pt-6 text-xs text-[#7f8aa3] sm:flex-row sm:items-center sm:justify-between"><p>© {new Date().getFullYear()} {siteName}. {t("footer", "rights")}</p><p>Live inventory only · Auditable wallet ledger · Role-based administration</p></div>
      </div>
    </footer>
  );
}
