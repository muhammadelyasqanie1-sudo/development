"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { dictionary, isRtl, LOCALES, type Locale, type Section } from "@/lib/i18n";

type I18nValue = { locale: Locale; dir: "ltr" | "rtl"; t: (section: Section, key: string) => string; setLocale: (next: Locale) => Promise<void> };

const I18nContext = createContext<I18nValue | null>(null);

const dictionaries = dictionary as unknown as Record<Locale, Record<string, Record<string, string>>>;

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const dir: "ltr" | "rtl" = isRtl(locale) ? "rtl" : "ltr";
  useEffect(() => { document.documentElement.lang = locale; document.documentElement.dir = dir; }, [locale, dir]);
  const setLocale = useCallback(async (next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    document.documentElement.dir = isRtl(next) ? "rtl" : "ltr";
    try { await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) }); } catch { /* local state still changes */ }
    router.refresh();
  }, [router]);
  const t = useCallback((section: Section, key: string) => { return dictionaries[locale]?.[section]?.[key] ?? dictionaries.en?.[section]?.[key] ?? key; }, [locale]);
  const value = useMemo(() => ({ locale, dir, t, setLocale }), [locale, dir, t, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue { const context = useContext(I18nContext); if (!context) throw new Error("useI18n must be used inside I18nProvider"); return context; }

export function localeDir(locale: Locale): "ltr" | "rtl" { return isRtl(locale) ? "rtl" : "ltr"; }

export const localeOptions = LOCALES;

export type AuthUser = { id: string; name: string; email: string; role: "customer" | "support" | "admin"; emailVerified: boolean; referralCode: string; locale: string };

export type AuthInitial = { user: AuthUser | null; csrfToken: string | null };

type AuthValue = AuthInitial & { setAuth: (next: AuthInitial) => void };

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ initial, children }: { initial: AuthInitial; children: ReactNode }) {
  const [auth, setAuth] = useState<AuthInitial>(initial);
  const value = useMemo(() => ({ ...auth, setAuth }), [auth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue { const context = useContext(AuthContext); if (!context) throw new Error("useAuth must be used inside AuthProvider"); return context; }

type ToastTone = "success" | "error" | "info";
type ToastItem = { id: string; message: string; tone: ToastTone };
type ToastValue = { toast: (message: string, tone?: ToastTone) => void };

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const remove = useCallback((id: string) => { setItems((current) => current.filter((item) => item.id !== id)); const timer = timers.current.get(id); if (timer) clearTimeout(timer); timers.current.delete(id); }, []);
  const toast = useCallback((message: string, tone: ToastTone = "info") => { const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; setItems((current) => [...current.slice(-3), { id, message, tone }]); const timer = setTimeout(() => remove(id), 5200); timers.current.set(id, timer); }, [remove]);
  useEffect(() => { const map = timers.current; return () => { for (const timer of map.values()) clearTimeout(timer); map.clear(); }; }, []);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 end-4 z-[120] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite" aria-atomic="false">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.div key={item.id} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ duration: 0.2 }} className="pointer-events-auto flex items-start gap-3 rounded-[14px] border border-line-strong bg-elevated/95 p-3.5 text-sm shadow-2xl backdrop-blur-xl" role={item.tone === "error" ? "alert" : "status"}>
              {item.tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> : item.tone === "error" ? <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" /> : <Info className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />}
              <p className="flex-1 leading-relaxed text-ink">{item.message}</p>
              <button type="button" onClick={() => remove(item.id)} className="rounded-md p-1 text-muted transition hover:bg-white/5 hover:text-ink" aria-label="Dismiss notification"><X className="size-3.5" aria-hidden="true" /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue { const context = useContext(ToastContext); if (!context) throw new Error("useToast must be used inside ToastProvider"); return context; }

export function Reveal({ children, delay = 0, className, as = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" | "article" }) {
  const reduce = useReducedMotion();
  const Component = motion[as];
  return (
    <Component initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={reduce ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, margin: "-70px" }} transition={{ duration: 0.55, delay, ease: [0.2, 0.7, 0.2, 1] }} className={className}>
      {children}
    </Component>
  );
}
