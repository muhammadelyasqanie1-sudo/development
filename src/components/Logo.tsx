import Link from "next/link";
import { cn } from "@/lib/format";

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Vantel home">
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-[11px] border border-white/10 bg-[#0b1020] shadow-[0_8px_24px_rgba(101,88,245,0.24)]">
        <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
          <defs>
            <linearGradient id="vantel-mark" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8b82ff" />
              <stop offset="1" stopColor="#16c8e8" />
            </linearGradient>
          </defs>
          <path
            d="M17 19l15 28 15-28"
            fill="none"
            stroke="url(#vantel-mark)"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="47" cy="17" r="3.5" fill="#16c8e8" />
        </svg>
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-accent/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </span>
      <span className="text-[1.06rem] font-semibold tracking-[0.16em] text-ink">VANTEL</span>
    </Link>
  );
}
