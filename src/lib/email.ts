export function appUrl(): string { const raw = process.env.APP_URL || "http://localhost:3000"; return raw.replace(/\/+$/, ""); }

export function isEmailConfigured(): boolean { return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM); }

export type EmailResult = { ok: boolean; error?: string; skipped?: boolean };

export async function sendEmail(input: { to: string; subject: string; text: string; html?: string }): Promise<EmailResult> { if (!isEmailConfigured()) return { ok: false, skipped: true, error: "Email delivery is not configured. Ask an administrator to set RESEND_API_KEY and EMAIL_FROM." }; try { const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [input.to], subject: input.subject, text: input.text, ...(input.html ? { html: input.html } : {}) }), signal: AbortSignal.timeout(10_000) }); if (!response.ok) return { ok: false, error: `Email provider rejected the message (HTTP ${response.status}).` }; return { ok: true }; } catch { return { ok: false, error: "Email provider could not be reached." }; } }

export async function sendVerificationEmail(to: string, token: string): Promise<EmailResult> { const link = `${appUrl()}/verify-email?token=${encodeURIComponent(token)}`; return sendEmail({ to, subject: "Verify your Vantel email", text: `Confirm your email address for Vantel:\n\n${link}\n\nThis link expires in 24 hours. If you did not create an account, ignore this message.` }); }

export async function sendPasswordResetEmail(to: string, token: string): Promise<EmailResult> { const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`; return sendEmail({ to, subject: "Reset your Vantel password", text: `Reset your Vantel password:\n\n${link}\n\nThis link expires in 1 hour and can be used once. If you did not request it, ignore this message.` }); }
