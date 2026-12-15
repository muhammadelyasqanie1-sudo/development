export function sanitizeNext(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] || "" : value || "";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "";
  if (raw.startsWith("/api") || raw.startsWith("/login") || raw.startsWith("/register")) return "";
  return raw.slice(0, 300);
}
