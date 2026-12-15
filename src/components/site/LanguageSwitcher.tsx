"use client";

import { Globe } from "lucide-react";
import { localeOptions, useI18n } from "@/components/providers";
import type { Locale } from "@/lib/i18n";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="relative inline-flex items-center text-muted">
      <span className="sr-only">{t("nav", "language")}</span>
      <Globe className="pointer-events-none absolute start-2.5 size-3.5" aria-hidden="true" />
      <select value={locale} onChange={(event) => void setLocale(event.target.value as Locale)} className={`appearance-none rounded-[10px] border border-line bg-white/[0.03] py-1.5 ps-8 pe-6 text-xs font-medium text-[#cdd4e6] transition hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-accent-2 ${compact ? "" : "min-w-[5.2rem]"}`} aria-label={t("nav", "language")}>
        {localeOptions.map((item) => (<option key={item.code} value={item.code} className="bg-bg-2 text-ink">{item.label}</option>))}
      </select>
      <span className="pointer-events-none absolute end-2 text-[0.6rem]">▾</span>
    </label>
  );
}
