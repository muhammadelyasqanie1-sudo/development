import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider, I18nProvider, ToastProvider } from "@/components/providers";
import { getCookieLocale, getSession } from "@/lib/auth";
import { isRtl, type Locale } from "@/lib/i18n";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });
const vazirmatn = Vazirmatn({ variable: "--font-vazirmatn", subsets: ["arabic", "latin"], display: "swap" });

const siteUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vantel — Your Global Virtual Number Marketplace",
    template: "%s · Vantel",
  },
  description:
    "Access legitimate virtual number services through a simple, secure, and transparent marketplace. Live offers appear only when a provider confirms stock.",
  applicationName: "Vantel",
  keywords: ["virtual numbers", "temporary phone numbers", "rental numbers", "SMS verification", "number marketplace"],
  authors: [{ name: "Vantel" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Vantel",
    title: "Vantel — Your Global Virtual Number Marketplace",
    description:
      "A transparent marketplace for virtual numbers. Live inventory, wallet ledger, and order tracking in one secure place.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vantel — Your Global Virtual Number Marketplace",
    description: "Legitimate virtual number services through a simple, secure, and transparent platform.",
  },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#080B14",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const locale = (await getCookieLocale()) as Locale;
  const initialAuth = {
    user: session
      ? {
          id: session.id,
          name: session.name,
          email: session.email,
          role: session.role,
          emailVerified: Boolean(session.emailVerifiedAt),
          referralCode: session.referralCode,
          locale: session.locale,
        }
      : null,
    csrfToken: session?.csrfToken ?? null,
  };

  return (
    <html
      lang={locale}
      dir={isRtl(locale) ? "rtl" : "ltr"}
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AuthProvider key={initialAuth.csrfToken ?? "anonymous"} initial={initialAuth}>
          <I18nProvider initialLocale={locale}>
            <ToastProvider>{children}</ToastProvider>
          </I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
