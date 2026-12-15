"use client";

import { Info, X } from "lucide-react";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "vantel-announcement-dismissed-v1";
const CHANGE_EVENT = "vantel-announcement-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function isDismissed() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AnnouncementBar({ message }: { message: string }) {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => false);
  if (!message || dismissed) return null;
  function dismiss() {
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch { /* ignore */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  return (
    <div className="relative z-40 border-b border-accent/20 bg-[linear-gradient(90deg,rgba(101,88,245,0.18),rgba(22,200,232,0.10))]">
      <div className="container-page flex min-h-10 items-center justify-center gap-2.5 py-2 text-center text-[0.78rem] text-[#d7dcf2] sm:text-[0.82rem]">
        <Info className="hidden size-3.5 shrink-0 text-accent-2 sm:block" aria-hidden="true" />
        <p className="leading-relaxed">{message}</p>
        <button type="button" onClick={dismiss} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted transition hover:bg-white/5 hover:text-ink" aria-label="Dismiss announcement"><X className="size-3.5" aria-hidden="true" /></button>
      </div>
    </div>
  );
}
