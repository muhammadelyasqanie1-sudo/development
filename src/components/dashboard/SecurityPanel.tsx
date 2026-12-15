"use client";

import { KeyRound, LockKeyhole, LogOut, MonitorSmartphone, ShieldCheck, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/format";

type SessionItem = {
  id: string;
  created_at: number;
  last_seen_at: number;
  expires_at: number;
  ip: string | null;
  user_agent: string | null;
  current: boolean;
};

export function SecurityPanel({ twofaEnabled, sessions }: { twofaEnabled: boolean; sessions: SessionItem[] }) {
  const { csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);

  // 2FA
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [twofaError, setTwofaError] = useState<string | null>(null);
  const [twofaBusy, setTwofaBusy] = useState<string | null>(null);
  const [disablePassword, setDisablePassword] = useState("");

  // Sessions
  const [sessionBusy, setSessionBusy] = useState<string | null>(null);

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    const result = await apiRequest<{ message?: string }>("/api/account/password", {
      method: "POST",
      body: { currentPassword, newPassword },
      csrfToken,
    });
    setPasswordBusy(false);
    if (!result.ok) {
      setPasswordError(result.message);
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast(result.data.message || "Password updated. Other sessions were signed out.", "success");
    router.refresh();
  }

  async function startSetup() {
    setTwofaError(null);
    setTwofaBusy("setup");
    const result = await apiRequest<{ secret?: string; uri?: string }>("/api/account/2fa", {
      method: "POST",
      body: { action: "setup" },
      csrfToken,
    });
    setTwofaBusy(null);
    if (!result.ok || !result.data.secret || !result.data.uri) {
      setTwofaError(result.ok ? "The server did not return a setup key." : result.message);
      return;
    }
    setSetup({ secret: result.data.secret, uri: result.data.uri });
    setCode("");
  }

  async function enableTwofa(event: FormEvent) {
    event.preventDefault();
    setTwofaError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setTwofaError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setTwofaBusy("enable");
    const result = await apiRequest<{ message?: string }>("/api/account/2fa", {
      method: "POST",
      body: { action: "enable", code: code.trim() },
      csrfToken,
    });
    setTwofaBusy(null);
    if (!result.ok) {
      setTwofaError(result.message);
      return;
    }
    setSetup(null);
    setCode("");
    toast(result.data.message || "Two-factor authentication is active.", "success");
    router.refresh();
  }

  async function disableTwofa(event: FormEvent) {
    event.preventDefault();
    setTwofaError(null);
    if (!disablePassword) {
      setTwofaError("Enter your password to disable two-factor authentication.");
      return;
    }
    setTwofaBusy("disable");
    const result = await apiRequest<{ message?: string }>("/api/account/2fa", {
      method: "POST",
      body: { action: "disable", password: disablePassword },
      csrfToken,
    });
    setTwofaBusy(null);
    if (!result.ok) {
      setTwofaError(result.message);
      return;
    }
    setDisablePassword("");
    toast(result.data.message || "Two-factor authentication is disabled.", "success");
    router.refresh();
  }

  async function signOutSession(sessionId: string) {
    setSessionBusy(sessionId);
    const result = await apiRequest<{ ok: boolean }>("/api/account/sessions", {
      method: "DELETE",
      body: { sessionId },
      csrfToken,
    });
    setSessionBusy(null);
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    toast("Session signed out.", "success");
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <LockKeyhole className="size-4 text-accent-2" aria-hidden="true" /> Change password
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Use at least 10 characters with a letter and a number. Changing your password signs out every other session.
        </p>
        <form onSubmit={changePassword} className="mt-4 space-y-4" noValidate>
          {passwordError ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{passwordError}</p> : null}
          <div>
            <label htmlFor="current-password" className="label">Current password</label>
            <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="input" required />
          </div>
          <div>
            <label htmlFor="new-password" className="label">New password</label>
            <input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="input" required />
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="label">Confirm new password</label>
            <input id="confirm-new-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="input" required />
          </div>
          <button type="submit" disabled={passwordBusy} className="btn btn-primary">
            {passwordBusy ? <Spinner /> : <LockKeyhole className="size-4" aria-hidden="true" />}
            {passwordBusy ? "Updating password…" : "Update password"}
          </button>
        </form>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <ShieldCheck className="size-4 text-accent-2" aria-hidden="true" /> Two-factor authentication
          </h2>
          <span className={`badge ${twofaEnabled ? "badge-success" : "badge-neutral"}`}>{twofaEnabled ? "Active" : "Off"}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Add a 6-digit code from an authenticator app when you sign in. This protects your wallet and orders if your password is leaked.
        </p>

        {twofaError ? <p className="mt-4 rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{twofaError}</p> : null}

        {twofaEnabled ? (
          <form onSubmit={disableTwofa} className="mt-4 space-y-3" noValidate>
            <p className="rounded-[12px] border border-success/25 bg-success/[0.07] p-3 text-xs leading-relaxed text-[#a5ecd3]">
              Two-factor authentication is active. To turn it off, confirm your password. Disabling lowers your account security.
            </p>
            <div>
              <label htmlFor="disable-2fa-password" className="label">Account password</label>
              <input id="disable-2fa-password" type="password" autoComplete="current-password" value={disablePassword} onChange={(event) => setDisablePassword(event.target.value)} className="input" required />
            </div>
            <button type="submit" disabled={twofaBusy !== null} className="btn btn-secondary">
              {twofaBusy === "disable" ? <Spinner /> : null}
              {twofaBusy === "disable" ? "Disabling…" : "Disable two-factor authentication"}
            </button>
          </form>
        ) : setup ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-[14px] border border-accent/25 bg-accent/[0.06] p-4">
              <p className="text-sm font-semibold text-ink">1. Add this key to your authenticator app</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Choose &quot;enter a setup key manually&quot; in your app. Use a time-based key with 6 digits and a 30-second period.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="break-all rounded-[10px] border border-line-strong bg-[#080b14] px-3 py-2 font-mono text-sm tracking-[0.14em] text-ink">{setup.secret}</code>
                <CopyButton value={setup.secret} label="Copy key" />
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-medium text-[#b9b3ff]">Show setup URI</summary>
                <div className="mt-2 flex flex-col gap-2">
                  <code className="break-all rounded-[10px] border border-line bg-[#080b14] p-3 font-mono text-[0.68rem] text-muted">{setup.uri}</code>
                  <div><CopyButton value={setup.uri} label="Copy URI" /></div>
                </div>
              </details>
              <p className="mt-3 text-[0.7rem] leading-relaxed text-muted">
                This page does not draw a QR code. If your app only accepts a QR code, paste the setup URI into a QR generator on your own device, or enter the key manually.
              </p>
            </div>
            <form onSubmit={enableTwofa} className="space-y-3" noValidate>
              <div>
                <label htmlFor="twofa-code" className="label">2. Enter the 6-digit code from the app</label>
                <input
                  id="twofa-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="input max-w-[220px] tracking-[0.35em]"
                  placeholder="000000"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={twofaBusy !== null} className="btn btn-primary">
                  {twofaBusy === "enable" ? <Spinner /> : <Smartphone className="size-4" aria-hidden="true" />}
                  {twofaBusy === "enable" ? "Verifying code…" : "Verify and enable"}
                </button>
                <button type="button" onClick={() => { setSetup(null); setCode(""); setTwofaError(null); }} disabled={twofaBusy !== null} className="btn btn-ghost">Cancel setup</button>
              </div>
            </form>
          </div>
        ) : (
          <button type="button" onClick={() => void startSetup()} disabled={twofaBusy !== null} className="btn btn-primary mt-4">
            {twofaBusy === "setup" ? <Spinner /> : <KeyRound className="size-4" aria-hidden="true" />}
            {twofaBusy === "setup" ? "Generating secure key…" : "Set up authenticator"}
          </button>
        )}
        <p className="mt-4 text-xs leading-relaxed text-muted">If you lose access to your authenticator and cannot sign in, contact support from the email address on your account.</p>
      </section>

      <section className="card p-5 sm:p-6 xl:col-span-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <MonitorSmartphone className="size-4 text-accent-2" aria-hidden="true" /> Active sessions
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">These devices are signed in to your account. Sign out any session you do not recognise, then change your password.</p>
        {sessions.length === 0 ? (
          <p className="mt-4 rounded-[12px] border border-dashed border-line p-4 text-sm text-muted">No active sessions were found.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {sessions.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                    {item.current ? <span className="badge badge-success">This device</span> : null}
                    <span className="break-all">{item.user_agent ? item.user_agent.slice(0, 80) : "Unknown device"}</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    IP {item.ip || "unknown"} · Started {formatDate(item.created_at, true)} · Last seen {formatDate(item.last_seen_at, true)} · Expires {formatDate(item.expires_at)}
                  </p>
                </div>
                {!item.current ? (
                  <button type="button" onClick={() => void signOutSession(item.id)} disabled={sessionBusy !== null} className="btn btn-secondary btn-sm shrink-0">
                    {sessionBusy === item.id ? <Spinner /> : <LogOut className="size-3.5" aria-hidden="true" />}
                    Sign out
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
