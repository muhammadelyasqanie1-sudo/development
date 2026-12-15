export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function formatMoney(minor: number, currency = "USD", locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`;
  }
}

export function formatDate(timestamp: number | null | undefined, withTime = false): string {
  if (!timestamp) return "—";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(timestamp));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) {
    const hours = minutes / 60;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hr`;
  }
  const days = minutes / 1440;
  return `${Number.isInteger(days) ? days : days.toFixed(1)} day${days === 1 ? "" : "s"}`;
}

export function numberTypeLabel(type: string): string {
  return type === "rental" ? "Rental" : "Temporary";
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  waiting_provider: "Waiting for provider",
  active: "Active",
  completed: "Completed",
  expired: "Expired",
  cancelled: "Cancelled",
  failed: "Failed",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
  requested: "Requested",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
  unknown: "Unknown",
  healthy: "Healthy",
  degraded: "Degraded",
  down: "Down",
};

export function statusLabel(value: string): string {
  return STATUS_LABELS[value] || value.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function statusTone(status: string): string {
  switch (status) {
    case "active":
    case "completed":
    case "paid":
    case "rewarded":
    case "healthy":
    case "approved":
    case "resolved":
      return "badge-success";
    case "processing":
    case "waiting_provider":
    case "pending":
    case "requested":
    case "open":
    case "in_progress":
    case "refund_pending":
    case "degraded":
      return "badge-warning";
    case "failed":
    case "cancelled":
    case "rejected":
    case "suspended":
    case "down":
    case "expired":
      return "badge-danger";
    default:
      return "badge-neutral";
  }
}

/** Parse a user-entered decimal amount into integer minor units without floating point. */
export function parseAmountToMinor(input: string): number | null {
  const clean = input.trim().replace(/,/g, "");
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  const whole = Number(match[1]);
  const frac = (match[2] || "").padEnd(2, "0");
  if (!Number.isSafeInteger(whole)) return null;
  return whole * 100 + Number(frac);
}

export function minorToInput(minor: number): string {
  const whole = Math.floor(minor / 100);
  const frac = String(minor % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}

export function timeRemaining(expiresAt: number | null | undefined, now = Date.now()): string {
  if (!expiresAt) return "—";
  const diff = expiresAt - now;
  if (diff <= 0) return "Expired";
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function excerpt(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
