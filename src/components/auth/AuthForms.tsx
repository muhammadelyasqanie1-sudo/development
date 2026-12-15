"use client";

import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth, useI18n, useToast } from "@/components/providers";
import { Spinner } from "@/components/ServiceIcon";
import { apiRequest } from "@/lib/client-api";

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-[12px] border border-danger/25 bg-danger/10 p-3.5 text-sm leading-relaxed text-[#ffb2be]" role="alert">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

function SuccessBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-[12px] border border-success/25 bg-success/10 p-3.5 text-sm leading-relaxed text-[#9cebcf]" role="status">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
  error?: string | null;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="input pe-12"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 end-2 my-auto grid size-8 place-items-center rounded-lg text-muted transition hover:bg-white/5 hover:text-ink"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
      {error ? <p id={`${id}-error`} className="mt-1.5 text-xs text-[#ff9baa]">{error}</p> : null}
    </div>
  );
}

type AuthPayload = {
  ok: boolean;
  user?: { id: string; name: string; email: string; role: "customer" | "support" | "admin"; emailVerified: boolean; referralCode: string; locale: string };
  csrfToken?: string;
};

export function LoginForm({ nextPath }: { nextPath: string }) {
  const { setAuth } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const result = await apiRequest<AuthPayload>("/api/auth/login", {
      body: { email, password, totp: needsTotp || totp ? totp : undefined },
    });
    if (!result.ok) {
      if (result.extra?.twoFactorRequired === true) setNeedsTotp(true);
      if (result.code === "TWO_FACTOR_REQUIRED") {
        setError(null);
        toast(t("auth", "authenticatorPrompt"), "info");
      } else {
        setError(result.message);
      }
      setLoading(false);
      return;
    }
    if (!result.data.user || !result.data.csrfToken) {
      setError(t("auth", "incompleteResponse"));
      setLoading(false);
      return;
    }
    setAuth({ user: result.data.user, csrfToken: result.data.csrfToken });
    toast(`${t("auth", "welcomeBack")} ${result.data.user.name}.`, "success");
    const role = result.data.user.role;
    const fallback = role === "admin" ? "/admin" : role === "support" ? "/admin/support" : "/dashboard";
    router.push(nextPath || fallback);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <ErrorBox message={error} /> : null}
      <div>
        <label htmlFor="login-email" className="label">{t("auth", "email")}</label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input"
          placeholder="you@example.com"
        />
      </div>
      <PasswordField id="login-password" label={t("auth", "password")} value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your password" />
      {needsTotp || totp.length > 0 ? (
        <div>
          <label htmlFor="login-totp" className="label">{t("auth", "totp")}</label>
          <input
            id="login-totp"
            name="totp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={totp}
            onChange={(event) => setTotp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="input tracking-[0.35em]"
            placeholder="000000"
          />
          <p className="mt-1.5 text-xs text-muted">{t("auth", "totpHint")}</p>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 pt-1">
        <Link href="/forgot-password" className="text-xs font-medium text-accent-2 hover:underline">{t("auth", "forgotPassword")}</Link>
        <span className="text-xs text-muted">{t("auth", "sessionsNote")}</span>
      </div>
      <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
        {loading ? <Spinner /> : <ShieldCheck className="size-4" aria-hidden="true" />}
        {loading ? t("auth", "signingIn") : t("auth", "signIn")}
      </button>
      <p className="pt-1 text-center text-sm text-muted">
        {t("auth", "newToVantel")}{" "}
        <Link href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"} className="font-medium text-accent-2 hover:underline">
          {t("auth", "createAccount")}
        </Link>
      </p>
    </form>
  );
}

type RegisterPayload = { ok: boolean; message?: string; emailConfigured?: boolean };

export function RegisterForm({ nextPath, initialReferral = "" }: { nextPath: string; initialReferral?: string }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [referral, setReferral] = useState(initialReferral.toUpperCase());
  const [error, setError] = useState<string | null>(null);
  const [fieldIssues, setFieldIssues] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldIssues(null);
    if (password !== confirm) {
      setFieldIssues(t("auth", "passwordsMismatch"));
      return;
    }
    setLoading(true);
    const result = await apiRequest<RegisterPayload>("/api/auth/register", {
      body: { name, email, password, referralCode: referral.trim() || undefined },
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setDone(result.data.message || t("auth", "accountReady"));
  }

  if (done) {
    const loginHref = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";
    return (
      <div className="space-y-4">
        <SuccessBox message={done} />
        <Link href={loginHref} className="btn btn-primary btn-lg w-full">
          {t("auth", "continueSignIn")} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
        <p className="text-center text-xs leading-relaxed text-muted">
          {t("auth", "afterSignInHint")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <ErrorBox message={error} /> : null}
      {fieldIssues ? <ErrorBox message={fieldIssues} /> : null}
      <div>
        <label htmlFor="reg-name" className="label">{t("auth", "fullName")}</label>
        <input id="reg-name" name="name" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="Alex Morgan" />
      </div>
      <div>
        <label htmlFor="reg-email" className="label">{t("auth", "email")}</label>
        <input id="reg-email" name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="input" placeholder="you@example.com" />
      </div>
      <PasswordField id="reg-password" label={t("auth", "password")} value={password} onChange={setPassword} autoComplete="new-password" placeholder={t("auth", "atLeast10")} />
      <p className="-mt-2 text-xs leading-relaxed text-muted">{t("auth", "passwordHint")}</p>
      <PasswordField id="reg-confirm" label={t("auth", "confirmPassword")} value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder={t("auth", "repeatPassword")} />
      <div>
        <label htmlFor="reg-referral" className="label">{t("auth", "referralCode")} <span className="font-normal text-muted">{t("auth", "referralOptional")}</span></label>
        <input
          id="reg-referral"
          name="referralCode"
          value={referral}
          onChange={(event) => setReferral(event.target.value.toUpperCase().slice(0, 24))}
          className="input uppercase"
          placeholder="e.g. VN-XXXXXX"
          autoComplete="off"
        />
      </div>
      <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
        {loading ? <Spinner /> : <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
        {loading ? t("auth", "creatingAccount") : t("auth", "createAccount")}
      </button>
      <p className="text-center text-xs leading-relaxed text-muted">
        {t("auth", "termsAccept")}{" "}
        <Link href="/legal/terms" className="text-accent-2 hover:underline">{t("auth", "terms")}</Link>,{" "}
        <Link href="/legal/privacy-policy" className="text-accent-2 hover:underline">{t("auth", "privacy")}</Link>, and{" "}
        <Link href="/legal/acceptable-use-policy" className="text-accent-2 hover:underline">{t("auth", "acceptableUse")}</Link>.
      </p>
      <p className="text-center text-sm text-muted">
        {t("auth", "alreadyHaveAccount")}{" "}
        <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className="font-medium text-accent-2 hover:underline">{t("auth", "signIn")}</Link>
      </p>
    </form>
  );
}

type MessagePayload = { ok: boolean; message?: string; emailConfigured?: boolean };

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ message: string; emailConfigured: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const result = await apiRequest<MessagePayload>("/api/auth/forgot-password", { body: { email } });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setDone({
      message: result.data.message || "If that email has an account, a reset link has been sent.",
      emailConfigured: result.data.emailConfigured !== false,
    });
  }

  if (done) {
    return (
      <div className="space-y-4">
        <SuccessBox message={done.message} />
        {!done.emailConfigured ? (
          <div className="rounded-[12px] border border-warning/25 bg-warning/10 p-3.5 text-xs leading-relaxed text-[#ffd68a]">
            Email delivery is not configured on this deployment, so no message can actually be sent. Ask an administrator to reset access or configure email delivery.
          </div>
        ) : null}
        <Link href="/login" className="btn btn-secondary w-full">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <ErrorBox message={error} /> : null}
      <div>
        <label htmlFor="forgot-email" className="label">{t("auth", "email")}</label>
        <input id="forgot-email" name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="input" placeholder="you@example.com" />
      </div>
      <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
        {loading ? <Spinner /> : null}
        {loading ? t("auth", "sending") : t("auth", "sendReset")}
      </button>
      <p className="text-center text-sm text-muted">
        {t("auth", "rememberedIt")} <Link href="/login" className="font-medium text-accent-2 hover:underline">{t("auth", "backToSignIn")}</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4">
        <ErrorBox message={t("auth", "missingToken")} />
        <Link href="/forgot-password" className="btn btn-primary w-full">{t("auth", "requestNew")}</Link>
      </div>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLocalError(null);
    if (password !== confirm) {
      setLocalError(t("auth", "passwordsMismatch"));
      return;
    }
    setLoading(true);
    const result = await apiRequest<MessagePayload>("/api/auth/reset-password", { body: { token, password } });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <SuccessBox message={t("auth", "resetDone")} />
        <Link href="/login" className="btn btn-primary btn-lg w-full">{t("auth", "signInNew")}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <ErrorBox message={error} /> : null}
      {localError ? <ErrorBox message={localError} /> : null}
      <PasswordField id="reset-password" label={t("auth", "newPassword")} value={password} onChange={setPassword} autoComplete="new-password" placeholder={t("auth", "atLeast10")} />
      <p className="-mt-2 text-xs leading-relaxed text-muted">{t("auth", "passwordHint")}</p>
      <PasswordField id="reset-confirm" label={t("auth", "confirmNewPassword")} value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder={t("auth", "repeatPassword")} />
      <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
        {loading ? <Spinner /> : <ShieldCheck className="size-4" aria-hidden="true" />}
        {loading ? t("auth", "resetting") : t("auth", "resetPassword")}
      </button>
      <p className="text-center text-xs leading-relaxed text-muted">{t("auth", "allSessionsSignedOut")}</p>
    </form>
  );
}

const verificationPromises = new Map<string, Promise<{ ok: boolean; message: string }>>();

function startVerification(token: string) {
  const existing = verificationPromises.get(token);
  if (existing) return existing;
  const promise = apiRequest<MessagePayload>("/api/auth/verify-email", { body: { token } }).then((result) => ({
    ok: result.ok,
    message: result.ok ? result.data.message || "Your email address is verified." : result.message,
  }));
  verificationPromises.set(token, promise);
  return promise;
}

export function VerifyEmailView({ token }: { token: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<{ status: "loading" | "success" | "error"; message: string }>(
    token
      ? { status: "loading", message: t("auth", "checking") }
      : { status: "error", message: t("auth", "missingVerificationToken") },
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    startVerification(token).then((result) => {
      if (!active) return;
      setState({ status: result.ok ? "success" : "error", message: result.message });
    });
    return () => {
      active = false;
    };
  }, [token]);

  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-white/[0.03] p-5 text-sm text-muted" role="status">
        <Spinner /> {t("auth", "loadingVerification")}
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <SuccessBox message={state.message} />
        <Link href="/dashboard" className="btn btn-primary btn-lg w-full">{t("auth", "goDashboard")} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorBox message={state.message} />
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Link href="/login" className="btn btn-primary flex-1">{t("auth", "signIn")}</Link>
        <Link href="/dashboard/settings" className="btn btn-secondary flex-1">{t("auth", "resendFromSettings")}</Link>
      </div>
      <p className="text-xs leading-relaxed text-muted">{t("auth", "resendHint")}</p>
    </div>
  );
}
