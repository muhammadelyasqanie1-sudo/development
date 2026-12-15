"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Globe2, LockKeyhole, Radio, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/components/providers";
import type { PublicStats } from "@/lib/catalog";
import { formatNumber } from "@/lib/format";

type FlagItem = { code: string; flag: string; name: string };

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] as const } },
};

export function Hero({ stats, flags }: { stats: PublicStats; flags: FlagItem[] }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const chips = [
    { ...(flags[0] || { code: "US", flag: "🇺🇸", name: "United States" }), className: "start-[-0.5rem] top-10 sm:start-2", delay: "0s" },
    { ...(flags[1] || { code: "GB", flag: "🇬🇧", name: "United Kingdom" }), className: "end-[-0.25rem] top-24 sm:end-2", delay: "1.2s" },
    { ...(flags[2] || { code: "AE", flag: "🇦🇪", name: "United Arab Emirates" }), className: "bottom-20 start-0 sm:start-3", delay: "0.6s" },
    { ...(flags[3] || { code: "DE", flag: "🇩🇪", name: "Germany" }), className: "bottom-6 end-2 sm:end-5", delay: "1.8s" },
  ];

  return (
    <section className="relative overflow-hidden pb-16 pt-12 lg:pb-24 lg:pt-20">
      <div className="pointer-events-none absolute inset-0 grid-lines" aria-hidden="true" />
      <div className="orb -start-24 top-16 size-[26rem] bg-accent/30" aria-hidden="true" />
      <div className="orb end-[-8rem] top-28 size-[30rem] bg-accent-2/20" aria-hidden="true" />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
        <motion.div variants={container} initial={reduce ? false : "hidden"} animate="show" className="relative z-10">
          <motion.div variants={item}>
            <span className="eyebrow">
              <span className="size-1.5 rounded-full bg-accent-2 animate-pulse-dot" aria-hidden="true" />
              {t("hero", "eyebrow")}
            </span>
          </motion.div>
          <motion.h1 variants={item} className="display mt-6 text-[2.55rem] leading-[1.06] text-ink sm:text-5xl lg:text-[3.85rem]">Your Global Virtual Number <span className="gradient-text">Marketplace</span></motion.h1>
          <motion.p variants={item} className="mt-6 max-w-xl text-base leading-relaxed text-[#aab4cb] sm:text-lg">{t("hero", "subtitle")}</motion.p>
          <motion.div variants={item} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/marketplace" className="btn btn-primary btn-lg">{t("hero", "primary")} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></Link>
            <Link href="/how-it-works" className="btn btn-secondary btn-lg">{t("hero", "secondary")}</Link>
          </motion.div>
          <motion.p variants={item} className="mt-5 flex max-w-lg items-start gap-2.5 text-[0.82rem] leading-relaxed text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />{t("hero", "note")}</motion.p>
          <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#9ba6bd]">
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-3.5 text-accent-2" aria-hidden="true" /> Verified inventory only</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-3.5 text-accent-2" aria-hidden="true" /> Auditable wallet ledger</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-3.5 text-accent-2" aria-hidden="true" /> Live order status</span>
          </motion.div>
        </motion.div>
        <motion.div initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.15, ease: [0.2, 0.7, 0.2, 1] }} className="relative mx-auto h-[440px] w-full max-w-[540px] sm:h-[480px]" aria-label="Live platform status illustration">
          <div className="absolute inset-0 overflow-hidden rounded-[28px] border border-line bg-[radial-gradient(circle_at_50%_40%,rgba(101,88,245,0.2),transparent_65%)]">
            <svg viewBox="0 0 540 480" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <defs><linearGradient id="hero-line" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6558F5" stopOpacity="0.65" /><stop offset="1" stopColor="#16C8E8" stopOpacity="0.4" /></linearGradient></defs>
              <path d="M70 90 C 180 130, 210 180, 275 238 S 380 330, 480 390" fill="none" stroke="url(#hero-line)" strokeWidth="1.2" className="network-line" />
              <path d="M470 70 C 390 130, 350 175, 290 232 S 180 330, 80 400" fill="none" stroke="url(#hero-line)" strokeWidth="1.2" className="network-line" />
              <path d="M80 260 C 180 260, 220 250, 275 238 S 400 210, 470 200" fill="none" stroke="url(#hero-line)" strokeWidth="1" className="network-line" />
              <circle cx="275" cy="238" r="5" fill="#16C8E8" />
              <circle cx="275" cy="238" r="14" fill="none" stroke="#16C8E8" strokeOpacity="0.3" />
              <circle cx="80" cy="90" r="3.5" fill="#8b82ff" />
              <circle cx="470" cy="70" r="3.5" fill="#8b82ff" />
              <circle cx="80" cy="400" r="3.5" fill="#16C8E8" />
              <circle cx="480" cy="390" r="3.5" fill="#16C8E8" />
            </svg>
            <div className="absolute inset-0 grid-lines opacity-60" aria-hidden="true" />
          </div>
          <div className="absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 sm:inset-x-10">
            <div className="card-premium p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-[11px] bg-accent/15 text-accent-2"><Radio className="size-4" aria-hidden="true" /></span><div><p className="text-sm font-semibold text-ink">Live marketplace signal</p><p className="text-[0.7rem] text-muted">Read from this deployment&apos;s database</p></div></div>
                <span className="flex items-center gap-1.5 text-[0.68rem] font-medium text-success"><span className="size-1.5 rounded-full bg-success animate-pulse-dot" aria-hidden="true" /> Live</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-[14px] border border-line bg-white/[0.025] p-3.5"><p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Live offers</p><p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{formatNumber(stats.liveOffers)}</p><p className="mt-1 text-[0.68rem] leading-snug text-muted">{stats.liveOffers > 0 ? "Verified and purchasable" : "Waiting for verified stock"}</p></div>
                <div className="rounded-[14px] border border-line bg-white/[0.025] p-3.5"><p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Countries</p><p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{formatNumber(stats.countries)}</p><p className="mt-1 text-[0.68rem] leading-snug text-muted">In the active catalog</p></div>
                <div className="rounded-[14px] border border-line bg-white/[0.025] p-3.5"><p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Providers</p><p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{formatNumber(stats.enabledProviders)}</p><p className="mt-1 text-[0.68rem] leading-snug text-muted">Enabled for fulfilment</p></div>
                <div className="rounded-[14px] border border-line bg-white/[0.025] p-3.5"><p className="text-[0.68rem] uppercase tracking-[0.08em] text-muted">Completed orders</p><p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">{formatNumber(stats.completedOrders)}</p><p className="mt-1 text-[0.68rem] leading-snug text-muted">Real recorded activity</p></div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-line bg-black/20 px-3 py-2.5 text-[0.72rem] text-[#aab4cb]"><Globe2 className="size-3.5 shrink-0 text-accent-2" aria-hidden="true" />No placeholder numbers, prices, or OTP deliveries are shown.</div>
            </div>
          </div>
          {chips.map((chip) => (
            <div key={chip.code} className={`absolute z-20 hidden items-center gap-2 rounded-[12px] border border-line-strong bg-elevated/90 px-3 py-2 text-xs shadow-xl backdrop-blur-md sm:flex ${chip.className} ${reduce ? "" : "animate-float"}`} style={{ animationDelay: chip.delay }}>
              <span className="text-base" aria-hidden="true">{chip.flag}</span>
              <div><p className="font-semibold text-ink">{chip.code}</p><p className="text-[0.62rem] text-muted">Catalog region</p></div>
            </div>
          ))}
          <div className="absolute -bottom-2 start-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-[14px] border border-line-strong bg-elevated/95 px-4 py-3 text-xs shadow-2xl backdrop-blur-md rtl:translate-x-1/2">
            <span className="grid size-8 place-items-center rounded-[10px] bg-success/10 text-success"><LockKeyhole className="size-4" aria-hidden="true" /></span>
            <div><p className="font-semibold text-ink">Server-verified payments</p><p className="text-[0.65rem] text-muted">No fake confirmations</p></div>
            <Sparkles className="ms-1 size-3.5 text-warning" aria-hidden="true" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
