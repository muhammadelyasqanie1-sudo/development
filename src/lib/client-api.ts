export type ApiIssue = { path: string; message: string };

export type ApiFailure = { ok: false; status: number; code: string; message: string; issues?: ApiIssue[]; extra?: Record<string, unknown> };

export type ApiResult<T> = { ok: true; status: number; data: T } | ApiFailure;

type RequestOptions = { method?: string; body?: unknown; csrfToken?: string | null };

export async function apiRequest<T>(url: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const method = (options.method || (options.body !== undefined ? "POST" : "GET")).toUpperCase();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.csrfToken) headers["x-csrf-token"] = options.csrfToken;
  let response: Response;
  try { response = await fetch(url, { method, headers, body: options.body !== undefined ? JSON.stringify(options.body) : undefined, credentials: "same-origin" }); } catch { return { ok: false, status: 0, code: "NETWORK_ERROR", message: "Could not reach the server. Check your connection and try again." }; }
  let payload: unknown = null;
  try { payload = await response.json(); } catch { payload = null; }
  if (response.ok) return { ok: true, status: response.status, data: payload as T };
  const errorObj = payload && typeof payload === "object" && "error" in payload ? ((payload as { error?: Record<string, unknown> }).error || null) : null;
  const code = typeof errorObj?.code === "string" ? errorObj.code : `HTTP_${response.status}`;
  const message = typeof errorObj?.message === "string" ? errorObj.message : response.status === 429 ? "Too many requests. Wait a moment and try again." : "Something went wrong. Try again.";
  const issues = Array.isArray(errorObj?.issues) ? (errorObj?.issues as ApiIssue[]) : undefined;
  return { ok: false, status: response.status, code, message, issues, extra: errorObj || undefined };
}

export function fieldError(issues: ApiIssue[] | undefined, path: string): string | null { if (!issues) return null; const match = issues.find((issue) => issue.path === path); return match ? match.message : null; }
