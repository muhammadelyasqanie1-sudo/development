"use client";

import { AlertTriangle, BadgeCheck, ShieldCheck, UserCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";

const ROLE_LABELS: Record<string, string> = { customer: "Customer", support: "Support staff", admin: "Administrator" };

export function UserAdminPanel({
  userId,
  name,
  role,
  status,
  emailVerified,
  isSelf,
}: {
  userId: string;
  name: string;
  role: string;
  status: string;
  emailVerified: boolean;
  isSelf: boolean;
}) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [nextRole, setNextRole] = useState(role);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<"suspend" | "role" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function post(key: string, body: Record<string, unknown>, successMessage: string) {
    setError(null);
    setBusy(key);
    const result = await apiRequest<{ ok: boolean }>(`/api/admin/users/${userId}`, { method: "POST", body, csrfToken });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      toast(result.message, "error");
      return;
    }
    setConfirm(null);
    setReason("");
    toast(successMessage, "success");
    router.refresh();
  }

  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><UserCog className="size-4 text-accent-2" aria-hidden="true" /> Account controls</h2>
      {isSelf ? (
        <p className="mt-3 rounded-[12px] border border-line bg-white/[0.025] p-3 text-xs leading-relaxed text-muted">
          This is your own account. You cannot suspend yourself or remove your own administrator role.
        </p>
      ) : null}
      {error ? <p className="mt-3 rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-xs leading-relaxed text-[#ffb2be]" role="alert">{error}</p> : null}

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Account status</p>
        {status === "active" ? (
          confirm === "suspend" ? (
            <div className="mt-2 rounded-[12px] border border-danger/25 bg-danger/[0.07] p-3.5">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-[#ffb2be]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> Suspending {name} signs them out of every session immediately.</p>
              <label htmlFor="suspend-reason" className="label mt-2.5">Reason <span className="font-normal text-muted">(optional, goes to the audit log)</span></label>
              <input id="suspend-reason" value={reason} onChange={(event) => setReason(event.target.value)} className="input" maxLength={500} placeholder="Why is this account being suspended?" />
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" disabled={busy !== null} onClick={() => void post("suspend", { action: "suspend", reason: reason.trim() || undefined }, "Account suspended and sessions revoked.")} className="btn btn-danger btn-sm">
                  {busy === "suspend" ? <Spinner /> : null} Yes, suspend account
                </button>
                <button type="button" onClick={() => setConfirm(null)} disabled={busy !== null} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <button type="button" disabled={isSelf || busy !== null} onClick={() => setConfirm("suspend")} className="btn btn-secondary btn-sm mt-2 w-full">Suspend account</button>
          )
        ) : (
          <button type="button" disabled={busy !== null} onClick={() => void post("activate", { action: "activate" }, "Account reactivated.")} className="btn btn-primary btn-sm mt-2 w-full">
            {busy === "activate" ? <Spinner /> : <BadgeCheck className="size-3.5" aria-hidden="true" />} Reactivate account
          </button>
        )}
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <label htmlFor="user-role" className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Role</label>
        <select id="user-role" value={nextRole} onChange={(event) => { setNextRole(event.target.value); setConfirm(null); }} className="select mt-2">
          {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">Admins manage the whole platform. Support staff can only view and answer support tickets.</p>
        {nextRole !== role ? (
          confirm === "role" ? (
            <div className="mt-3 rounded-[12px] border border-warning/25 bg-warning/[0.07] p-3.5">
              <p className="text-xs leading-relaxed text-[#ffe1a8]">Change {name}&apos;s role from {ROLE_LABELS[role]} to {ROLE_LABELS[nextRole]}? The change takes effect on their next request.</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" disabled={busy !== null} onClick={() => void post("role", { action: "role", role: nextRole }, `Role changed to ${ROLE_LABELS[nextRole]}.`)} className="btn btn-primary btn-sm">
                  {busy === "role" ? <Spinner /> : <ShieldCheck className="size-3.5" aria-hidden="true" />} Yes, change role
                </button>
                <button type="button" onClick={() => setNextRole(role)} disabled={busy !== null} className="btn btn-ghost btn-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirm("role")} disabled={isSelf && nextRole !== "admin"} className="btn btn-secondary btn-sm mt-2.5 w-full">Apply role change</button>
          )
        ) : null}
      </div>

      {!emailVerified ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Email verification</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Mark the email as verified only when you have reason to trust it, for example after helping the customer through support.</p>
          <button type="button" disabled={busy !== null} onClick={() => void post("verify", { action: "verify_email" }, "Email marked as verified.")} className="btn btn-secondary btn-sm mt-2 w-full">
            {busy === "verify" ? <Spinner /> : <BadgeCheck className="size-3.5" aria-hidden="true" />} Mark email as verified
          </button>
        </div>
      ) : null}

      <p className="mt-4 text-[0.68rem] leading-relaxed text-muted">Every action here is written to the audit log with your account ID and IP address.</p>
    </section>
  );
}
