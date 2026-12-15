# Vantel — Virtual Number Marketplace

A production-oriented marketplace for temporary and rental virtual numbers: catalog and offer pages, wallet-based checkout, order and OTP tracking, refunds, referrals, support tickets, and an admin panel with roles and audit logs.

**Honesty rules built into the UI:** the app never invents inventory, payments, OTP delivery, reviews, or metrics. With no provider stock, the marketplace shows *live inventory unavailable*. With no approved reviews, it shows an empty state. With no Stripe/Resend/Twilio keys, the related features say they are not configured.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, lucide-react, Zod 4
- SQLite through Node's built-in `node:sqlite` (no native build step)
- Stripe Checkout over REST + signed webhooks; Resend over REST; Twilio over REST
- Tests with `node:test` + `tsx`

## Quick start (local)

```bash
npm install
cp .env.example .env.local
# Fill SESSION_SECRET and APP_ENCRYPTION_KEY: openssl rand -hex 32
# Optional first admin: ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME
npm run dev
```

Open http://localhost:3000. On first DB open the schema is created and seeded with countries, services, FAQs, legal pages, and a disabled Twilio provider plus an enabled `manual` provider.

To create or reset an administrator at any time:

```bash
npm run admin:create -- --email admin@example.com --password 'a-strong-password' --name "Admin"
```

The admin panel is at `/admin`. Customers use `/dashboard`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | yes | SQLite file path. Default `./data/vantel.db`. In containers use `/data/vantel.db` on a volume. |
| `APP_URL` | yes | Public base URL for Stripe redirects, email links, and metadata. |
| `SESSION_SECRET` | yes | Signs session cookies. `openssl rand -hex 32`. |
| `APP_ENCRYPTION_KEY` | yes | Encrypts phone numbers, OTP message bodies, and 2FA secrets (AES-256-GCM). `openssl rand -hex 32`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | no | Creates the first administrator when the database has none. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | for card deposits | Enables Stripe Checkout wallet top-ups and the webhook route. |
| `RESEND_API_KEY`, `EMAIL_FROM` | for email | Sends verification and password-reset emails. Without it, the UI reports email delivery as unavailable. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | for Twilio | Allows enabling the Twilio adapter in Admin → Settings & providers. |
| `SUPPORT_EMAIL` | no | Shown as the support contact address. |

Never commit `.env.local`. Only `.env.example` is tracked.

## Payments (Stripe)

1. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `APP_URL`.
2. In the Stripe dashboard, add a webhook endpoint pointing to `{APP_URL}/api/webhooks/stripe` for `checkout.session.completed`, `checkout.session.expired`, and `checkout.session.async_payment_succeeded`.
3. Wallet top-up uses Checkout `mode=payment` with `metadata.payment_id` and `client_reference_id`.

Webhook handling verifies the `Stripe-Signature` HMAC (with timestamp tolerance) before doing anything, records every delivery in `payment_events`, and credits the wallet exactly once per payment through a unique ledger reference. A "Reconcile" action on the wallet page asks Stripe directly about a pending session. Without the keys, deposits are disabled and the UI says so.

## Fulfilment and providers

- **manual** (enabled by default, no external key): checkout debits the wallet and reserves local stock, leaving the order `waiting_provider`. An administrator opens the order in Admin → Orders and either assigns a verified number (order becomes `active`, with expiry) or fails and refunds it. Administrators can add inbound messages and codes for the manual provider. This is real fulfilment work done by a person; the app does not fabricate numbers.
- **twilio** (seeded disabled): set `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`, then enable it in Admin → Settings & providers. The adapter has timeouts, limited retries, and a circuit breaker. It is untested against a live Twilio account in this workspace; test it with real credentials before relying on it.

Order flow: `pending_payment` → `processing` → `waiting_provider` → `active` → `completed` / `expired`, with `failed`, `cancelled`, `refund_pending`, and `refunded` branches. A provider failure after the wallet debit automatically refunds the full amount and restores local stock. An expiry sweep releases provider numbers and marks orders expired.

Wallet amounts are integer minor units (USD cents). Every ledger row has a unique reference, so retries and webhook replays are idempotent.

## Refunds

Customers can request a refund on an `active`, `completed`, or `expired` order. The order moves to `refund_pending` and an administrator approves (wallet credit, provider release first when configured) or rejects (the order returns to its previous status) in Admin → Payments & refunds.

## Roles

- **customer**: own orders, OTP view, wallet, referrals, notifications, support tickets, profile, security (password, TOTP 2FA, session revoke).
- **support**: read-only access to tickets and the ability to reply and change ticket status/priority. No access to admin-only pages or APIs.
- **admin**: everything, including catalog, offers, stock, users, wallet adjustments, settings, providers, content, testimonials moderation, refunds, and the audit log.

Every non-GET API request enforces an origin check and CSRF token. Sensitive admin actions are written to the audit log. Security headers and a Content Security Policy are set in `next.config.ts`.

## i18n

Locales: English (`en`), Persian (`fa`), Dari (`prs`), Pashto (`ps`), Arabic (`ar`), with RTL direction for `fa`, `prs`, `ps`, and `ar`. Translation dictionaries now cover navigation, hero, footer, common actions, auth forms, and dashboard/admin labels. Long-form legal, FAQ, and catalog content stays in English. This is stated in the app's Settings page.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and start |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit and integration tests on in-memory SQLite |
| `npm run admin:create` | Create, promote, or reset an administrator |
| `npm run backup` | Online SQLite backup (`VACUUM INTO`) into `backups/`, keeping the newest `BACKUP_KEEP` (default 14) |

Back up the SQLite file and keep `SESSION_SECRET` / `APP_ENCRYPTION_KEY` safe: losing the encryption key makes stored phone numbers and OTP messages unreadable.

## Tests

`npm test` runs focused tests against in-memory SQLite:

- wallet credit/debit idempotency and insufficient funds
- order lifecycle: idempotent purchase, price mismatch, cancel, admin assign/fail/complete, manual message code extraction, owner vs. staff views, referral reward once
- refund request: reject restores the order, approve credits the wallet once
- simulated provider reservation failure: automatic refund and stock restore
- password hashing, AES-GCM round trip, TOTP
- Stripe webhook: invalid/missing/expired signature rejected, valid event credits once, duplicate delivery ignored, unpaid session not credited

Not covered by automated tests (no live credentials here): real Stripe Checkout sessions, Resend delivery, live Twilio calls, browser-level end-to-end flows.

## Docker

```bash
docker build -t vantel .
docker run --rm -p 3000:3000 \
  -v vantel-data:/data \
  -e APP_URL=http://localhost:3000 \
  -e SESSION_SECRET="$(openssl rand -hex 32)" \
  -e APP_ENCRYPTION_KEY="$(openssl rand -hex 32)" \
  -e ADMIN_EMAIL=admin@example.com \
  -e ADMIN_PASSWORD='a-strong-password' \
  vantel
```

The image runs as a non-root user, stores SQLite at `/data/vantel.db`, and exposes a health check on `/api/health`.

## Deploying on Railway

1. Push the repository to GitHub and create a Railway service from it. `railway.json` selects the Dockerfile build and `/api/health` as the health check.
2. Add a persistent volume mounted at `/data` so the database survives deploys.
3. Set service variables: `APP_URL` (your public Railway URL), `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, and optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD` for the first boot, plus Stripe/Resend/Twilio keys when available.
4. In Stripe, register `{APP_URL}/api/webhooks/stripe`.
5. Run `npm run backup` on a schedule (Railway cron or a sidecar) or copy the volume snapshot, and keep backups off the same volume.

## Known limitations

- With no provider connected and no offers created by an admin, the marketplace honestly shows "live inventory unavailable". Add offers in Admin → Offers & stock after a real provider or manual stock process is in place.
- Twilio, Stripe, and Resend paths are implemented against their REST APIs but were not exercised with live accounts in this workspace.
- Translation coverage is partial as described above.
- SQLite suits a single instance with a persistent disk. Running several replicas against one file is not supported.
