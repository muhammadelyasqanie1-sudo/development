"use client";

import { BadgeCheck, MailWarning, Save, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CopyButton } from "@/components/CopyButton";
import { useAuth, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/format";

type SerializedUser = { id: string; name: string; email: string; role: "customer" | "support" | "admin"; emailVerified: boolean; referralCode: string; locale: string };

export function ProfileForm({
  initialName,
  email,
  emailVerified,
  referralCode,
  createdAt,
  role,
}: {
  initialName: string;
  email: string;
  emailVerified: boolean;
  referralCode: string;
  createdAt: number;
  role: string;
}) {
  const { setAuth, csrfToken } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Enter a name of at least 2 characters.");
      return;
    }
    setBusy(true);
    const result = await apiRequest<{ ok: boolean; user?: SerializedUser }>("/api/account/profile", {
      method: "PATCH",
      body: { name: name.trim() },
      csrfToken,
    });
    setBusy(false);
    if (!result.ok || !result.data.user) {
      setError(result.ok ? "The profile was updated but the response was incomplete." : result.message);
      return;
    }
    setAuth({ user: result.data.user, csrfToken });
    setName(result.data.user.name);
    toast("Profile updated.", "success");
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr] xl:items-start">
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <UserRound className="size-4 text-accent-2" aria-hidden="true" /> Personal details
        </h2>
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          {error ? <p className="rounded-[12px] border border-danger/25 bg-danger/10 p-3 text-sm text-[#ffb2be]" role="alert">{error}</p> : null}
          <div>
            <label htmlFor="profile-name" className="label">Full name</label>
            <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" className="input" required />
            <p className="mt-1.5 text-xs text-muted">This name appears on support tickets and on reviews you submit.</p>
          </div>
          <div>
            <label htmlFor="profile-email" className="label">Email address</label>
            <input id="profile-email" value={email} readOnly className="input cursor-not-allowed opacity-70" aria-describedby="profile-email-help" />
            <p id="profile-email-help" className="mt-1.5 text-xs leading-relaxed text-muted">
              Your email is used for sign-in and notifications. Changing it is not available in the dashboard yet; contact support for help.
            </p>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? <Spinner /> : <Save className="size-4" aria-hidden="true" />}
            {busy ? "Saving…" : "Save changes"}
          </button>
        </form>
      </section>

      <div className="space-y-6">
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Account overview</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Email status</dt>
              <dd>
                {emailVerified ? (
                  <span className="badge badge-success"><BadgeCheck className="size-3" aria-hidden="true" /> Verified</span>
                ) : (
                  <span className="badge badge-warning"><MailWarning className="size-3" aria-hidden="true" /> Not verified</span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3"><dt className="text-muted">Role</dt><dd className="capitalize text-[#d7dcf2]">{role}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-muted">Member since</dt><dd className="text-[#d7dcf2]">{formatDate(createdAt)}</dd></div>
          </dl>
        </section>
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Your referral code</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-[10px] border border-accent/30 bg-accent/10 px-3.5 py-2 font-mono text-sm font-semibold tracking-[0.14em] text-ink">{referralCode}</span>
            <CopyButton value={referralCode} label="Copy code" />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">Share it with new customers. Rewards are explained on the referrals page.</p>
          <a href="/dashboard/referrals" className="mt-3 inline-block text-xs font-medium text-accent-2 hover:underline">Open referrals</a>
        </section>
      </div>
    </div>
  );
}
