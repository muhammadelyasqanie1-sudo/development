"use client";

import { BadgeCheck, Globe2, Languages, MailWarning } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ResendVerification } from "@/components/dashboard/ResendVerification";
import { localeOptions, useI18n, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import type { Locale } from "@/lib/i18n";

export function AccountSettings({
  email,
  role,
  referralCode,
  emailVerified,
  emailConfigured,
}: {
  email: string;
  role: string;
  referralCode: string;
  emailVerified: boolean;
  emailConfigured: boolean;
}) {
  const { locale, setLocale } = useI18n();
  const { toast } = useToast();
  const [busy, setBusy] = useState<Locale | null>(null);

  async function pick(next: Locale) {
    if (next === locale) return;
    setBusy(next);
    await setLocale(next);
    setBusy(null);
    toast("Language preference saved.", "success");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Languages className="size-4 text-accent-2" aria-hidden="true" /> Language and text direction
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Choose the interface language. Persian, Dari, Pashto, and Arabic switch the layout to right-to-left.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {localeOptions.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => void pick(option.code)}
              disabled={busy !== null}
              aria-pressed={locale === option.code}
              className={`flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-sm font-medium transition ${
                locale === option.code
                  ? "border-accent/50 bg-accent/15 text-ink"
                  : "border-line bg-white/[0.02] text-[#c3cbe0] hover:border-line-strong hover:text-ink"
              }`}
            >
              <span>{option.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted">
                {busy === option.code ? <Spinner /> : null}
                {option.dir === "rtl" ? "RTL" : "LTR"}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 rounded-[12px] border border-line bg-white/[0.02] p-3.5 text-xs leading-relaxed text-muted">
          Translation coverage has been expanded: navigation, auth forms, dashboard labels, and common actions are translated. Long page content and legal documents remain in English. Nothing is presented as fully translated when it is not.
        </p>
      </section>

      <div className="space-y-6">
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <Globe2 className="size-4 text-accent-2" aria-hidden="true" /> Email verification
          </h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{email}</p>
              <p className="mt-1 text-xs text-muted">{role} account · code {referralCode}</p>
            </div>
            {emailVerified ? (
              <span className="badge badge-success"><BadgeCheck className="size-3" aria-hidden="true" /> Verified</span>
            ) : (
              <span className="badge badge-warning"><MailWarning className="size-3" aria-hidden="true" /> Not verified</span>
            )}
          </div>
          {!emailVerified ? (
            <div className="mt-4 space-y-3">
              {!emailConfigured ? (
                <p className="rounded-[12px] border border-warning/25 bg-warning/[0.08] p-3.5 text-xs leading-relaxed text-[#ffe1a8]">
                  Email delivery is not configured on this deployment, so a verification message cannot be sent yet. Your account still works. Ask an administrator to configure RESEND_API_KEY and EMAIL_FROM.
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-muted">Verification links expire after 24 hours. If you did not get the email, check your spam folder or request a new link.</p>
              )}
              <ResendVerification compact />
            </div>
          ) : (
            <p className="mt-4 text-xs leading-relaxed text-muted">Your email address is verified. It is used for sign-in, password recovery, and account notifications.</p>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink">Account preferences</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3"><dt className="text-muted">Display currency</dt><dd className="text-[#d7dcf2]">USD (wallet currency)</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-muted">Withdrawals</dt><dd className="text-[#d7dcf2]">Not supported yet</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-muted">Email notifications</dt><dd className="text-[#d7dcf2]">In-dashboard only</dd></div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Transactional email for verification and password reset is the only email currently implemented. Order and wallet updates appear in Notifications inside this dashboard.
          </p>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink">Legal documents</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              { slug: "terms", label: "Terms of Service" },
              { slug: "privacy-policy", label: "Privacy Policy" },
              { slug: "refund-policy", label: "Refund Policy" },
              { slug: "acceptable-use-policy", label: "Acceptable Use Policy" },
            ].map((item) => (
              <Link key={item.slug} href={`/legal/${item.slug}`} className="rounded-[11px] border border-line bg-white/[0.02] px-3.5 py-2.5 text-sm text-[#c3cbe0] transition hover:border-line-strong hover:text-ink">
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
