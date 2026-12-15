export type SeedCountry = {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  region: string;
  description: string;
  sortOrder: number;
};

export const SEED_COUNTRIES: SeedCountry[] = [
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸", region: "North America", description: "United States numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 1 },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧", region: "Europe", description: "United Kingdom numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 2 },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦", region: "North America", description: "Canadian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 3 },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪", region: "Europe", description: "German numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 4 },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷", region: "Europe", description: "French numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 5 },
  { code: "NL", name: "Netherlands", dialCode: "+31", flag: "🇳🇱", region: "Europe", description: "Dutch numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 6 },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺", region: "Oceania", description: "Australian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 7 },
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳", region: "Asia", description: "Indian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 8 },
  { code: "PK", name: "Pakistan", dialCode: "+92", flag: "🇵🇰", region: "Asia", description: "Pakistani numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 9 },
  { code: "AE", name: "United Arab Emirates", dialCode: "+971", flag: "🇦🇪", region: "Middle East", description: "UAE numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 10 },
  { code: "SA", name: "Saudi Arabia", dialCode: "+966", flag: "🇸🇦", region: "Middle East", description: "Saudi numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 11 },
  { code: "TR", name: "Türkiye", dialCode: "+90", flag: "🇹🇷", region: "Middle East", description: "Turkish numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 12 },
  { code: "ES", name: "Spain", dialCode: "+34", flag: "🇪🇸", region: "Europe", description: "Spanish numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 13 },
  { code: "IT", name: "Italy", dialCode: "+39", flag: "🇮🇹", region: "Europe", description: "Italian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 14 },
  { code: "BR", name: "Brazil", dialCode: "+55", flag: "🇧🇷", region: "South America", description: "Brazilian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 15 },
  { code: "MX", name: "Mexico", dialCode: "+52", flag: "🇲🇽", region: "North America", description: "Mexican numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 16 },
  { code: "ID", name: "Indonesia", dialCode: "+62", flag: "🇮🇩", region: "Asia", description: "Indonesian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 17 },
  { code: "PH", name: "Philippines", dialCode: "+63", flag: "🇵🇭", region: "Asia", description: "Philippine numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 18 },
  { code: "NG", name: "Nigeria", dialCode: "+234", flag: "🇳🇬", region: "Africa", description: "Nigerian numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 19 },
  { code: "ZA", name: "South Africa", dialCode: "+27", flag: "🇿🇦", region: "Africa", description: "South African numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 20 },
  { code: "AF", name: "Afghanistan", dialCode: "+93", flag: "🇦🇫", region: "Asia", description: "Afghan numbers are available only when a connected provider returns verified stock for the selected service and number type.", sortOrder: 21 },
];

export type SeedService = {
  slug: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  brandColor: string;
  restrictions: string;
  terms: string;
  popularity: number;
};

const brandNote = (name: string) =>
  `${name} is a trademark of its owner. Vantel is not affiliated with or endorsed by ${name}. A number that works for one service may fail for another; acceptance depends on the provider and the service's own rules.`;

export const SEED_SERVICES: SeedService[] = [
  { slug: "general-sms", name: "General SMS", category: "Messaging", description: "SMS-capable numbers for ordinary verification and receiving messages, subject to provider rules.", icon: "message-square", brandColor: "#6558F5", restrictions: "No bulk account creation, spam, fraud, or bypassing platform limits.", terms: "Use only for lawful, personal, or authorised business purposes. Provider terms also apply.", popularity: 100 },
  { slug: "voice", name: "Voice Calls", category: "Voice", description: "Numbers with voice capability for receiving calls where a connected provider offers it.", icon: "phone", brandColor: "#16C8E8", restrictions: "No emergency calling, harassment, or impersonation.", terms: "Voice availability depends on the connected provider and the selected country.", popularity: 80 },
  { slug: "whatsapp", name: "WhatsApp", category: "Social", description: "Use-case category for WhatsApp verification. Acceptance is never guaranteed.", icon: "message-circle", brandColor: "#25D366", restrictions: "Do not use for spam, bulk account registration, or evading a WhatsApp ban.", terms: brandNote("WhatsApp"), popularity: 95 },
  { slug: "telegram", name: "Telegram", category: "Social", description: "Use-case category for Telegram verification. Acceptance is never guaranteed.", icon: "send", brandColor: "#2AABEE", restrictions: "Do not use for spam, bulk account registration, or evading a Telegram ban.", terms: brandNote("Telegram"), popularity: 90 },
  { slug: "google", name: "Google", category: "Technology", description: "Use-case category for Google verification. Acceptance is never guaranteed.", icon: "search", brandColor: "#4285F4", restrictions: "Do not use to create accounts in bulk or to bypass Google account limits.", terms: brandNote("Google"), popularity: 85 },
  { slug: "microsoft", name: "Microsoft", category: "Technology", description: "Use-case category for Microsoft verification. Acceptance is never guaranteed.", icon: "grid-2x2", brandColor: "#F25022", restrictions: "Do not use to create accounts in bulk or to bypass Microsoft limits.", terms: brandNote("Microsoft"), popularity: 75 },
  { slug: "instagram", name: "Instagram", category: "Social", description: "Use-case category for Instagram verification. Acceptance is never guaranteed.", icon: "camera", brandColor: "#E1306C", restrictions: "Do not use for spam, fake engagement, or evading a platform ban.", terms: brandNote("Instagram"), popularity: 70 },
  { slug: "facebook", name: "Facebook", category: "Social", description: "Use-case category for Facebook verification. Acceptance is never guaranteed.", icon: "users", brandColor: "#1877F2", restrictions: "Do not use for spam, fake accounts, or evading a platform ban.", terms: brandNote("Facebook"), popularity: 60 },
  { slug: "tiktok", name: "TikTok", category: "Social", description: "Use-case category for TikTok verification. Acceptance is never guaranteed.", icon: "music-2", brandColor: "#25F4EE", restrictions: "Do not use for spam, fake engagement, or evading a platform ban.", terms: brandNote("TikTok"), popularity: 65 },
  { slug: "x", name: "X", category: "Social", description: "Use-case category for X verification. Acceptance is never guaranteed.", icon: "at-sign", brandColor: "#F5F7FF", restrictions: "Do not use for spam, fake accounts, or evading a platform ban.", terms: brandNote("X"), popularity: 50 },
  { slug: "amazon", name: "Amazon", category: "Commerce", description: "Use-case category for Amazon verification. Acceptance is never guaranteed.", icon: "shopping-bag", brandColor: "#FF9900", restrictions: "Do not use for fraud, fake reviews, or breaching marketplace rules.", terms: brandNote("Amazon"), popularity: 45 },
  { slug: "discord", name: "Discord", category: "Social", description: "Use-case category for Discord verification. Acceptance is never guaranteed.", icon: "gamepad-2", brandColor: "#5865F2", restrictions: "Do not use for spam, fake engagement, or evading a platform ban.", terms: brandNote("Discord"), popularity: 40 },
  { slug: "uber", name: "Uber", category: "Commerce", description: "Use-case category for Uber verification. Acceptance is never guaranteed.", icon: "car-front", brandColor: "#F5F7FF", restrictions: "Do not use for fraud or to breach transport-platform rules.", terms: brandNote("Uber"), popularity: 35 },
  { slug: "linkedin", name: "LinkedIn", category: "Social", description: "Use-case category for LinkedIn verification. Acceptance is never guaranteed.", icon: "linkedin", brandColor: "#0A66C2", restrictions: "Do not use for fake profiles, spam, or recruitment fraud.", terms: brandNote("LinkedIn"), popularity: 30 },
];

export const SEED_FAQS: { question: string; answer: string; category: string; sortOrder: number }[] = [
  {
    question: "Is the number inventory live?",
    answer: "Yes. Vantel displays an offer only when a connected provider or an administrator has recorded verified stock. If no provider is connected and no stock is recorded, the marketplace shows an honest empty state with no invented numbers or prices.",
    category: "Inventory",
    sortOrder: 1,
  },
  {
    question: "How is my wallet funded?",
    answer: "Wallet deposits use Stripe Checkout when Stripe is configured. Vantel never receives or stores your full card details. A deposit is credited only after Stripe verifies the payment on the server.",
    category: "Payments",
    sortOrder: 2,
  },
  {
    question: "How are orders paid?",
    answer: "Orders are paid from your wallet balance in US dollars. The wallet uses integer minor units and a ledger, so every debit and credit has an auditable reference.",
    category: "Payments",
    sortOrder: 3,
  },
  {
    question: "When do I receive the number?",
    answer: "Some providers assign a number immediately after payment. A manual provider places the order in 'Waiting for provider' until an administrator assigns the verified number. The order page shows the real status and refreshes automatically.",
    category: "Orders",
    sortOrder: 4,
  },
  {
    question: "Will WhatsApp, Telegram, or Google accept the number?",
    answer: "No guarantee is made. Service names are use-case categories only. Each third-party service applies its own rules, and it can reject a number for reasons outside Vantel's control. Do not buy a number expecting guaranteed acceptance.",
    category: "Usage",
    sortOrder: 5,
  },
  {
    question: "What happens if a number cannot be provided?",
    answer: "If the provider cannot reserve a number after your wallet is charged, the order fails and the full amount returns to your wallet automatically with a ledger reference.",
    category: "Refunds",
    sortOrder: 6,
  },
  {
    question: "Can I cancel or request a refund?",
    answer: "You can cancel an order while it is waiting for the provider; the amount returns to your wallet. Active or completed numbers can be submitted for review. Approved refunds return to your Vantel wallet, not to your card. See the Refund Policy for details.",
    category: "Refunds",
    sortOrder: 7,
  },
  {
    question: "Are withdrawals supported?",
    answer: "Not at this time. Wallet balances can be used for orders and approved refunds return to the wallet. No withdrawal button is shown because no withdrawal method is connected.",
    category: "Wallet",
    sortOrder: 8,
  },
  {
    question: "How does the referral programme work?",
    answer: "Every customer has a personal referral code. When a new customer signs up with that code and completes a first paid activation, the referral is reviewed and any configured reward is credited to the referrer's wallet. Self-referrals and duplicate rewards are blocked by the database.",
    category: "Referrals",
    sortOrder: 9,
  },
  {
    question: "Do you help create accounts or bypass verification?",
    answer: "No. Vantel does not provide bulk account creation, fake engagement, ban evasion, or bypass tools. Accounts that abuse numbers are suspended, and provider terms and applicable law apply.",
    category: "Usage",
    sortOrder: 10,
  },
];

export const SEED_LEGAL: { slug: string; title: string; body: string }[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    body: `Last updated: 15 December 2026

1. The service
Vantel is a marketplace interface that lets you find, buy, and manage virtual phone numbers supplied by connected providers or fulfilled by Vantel staff. Vantel is not a telecommunications carrier. Carrier and provider terms also apply.

2. Eligibility and accounts
You must provide accurate account information and keep your sign-in details secure. You are responsible for activity under your account. We may suspend accounts that breach these terms, applicable law, or provider rules.

3. Inventory and pricing
Offers are shown only when stock is recorded. Prices are shown in US dollars before purchase. The amount you confirm is the amount debited from your wallet. Vantel does not guarantee that a third-party service will accept any number.

4. Acceptable use
You may not use numbers for unlawful activity, fraud, harassment, spam, bulk account creation, evasion of a third-party ban, or any purpose prohibited by a provider. You may not resell numbers unless your provider agreement permits it.

5. Payments and wallet
Wallet funds are held as a prepaid balance for orders on Vantel. They are not a bank deposit and do not earn interest. You authorise Vantel to debit your wallet for orders you confirm. Ledger records are the authoritative record of balance changes.

6. Refunds
Approved refunds are credited to your Vantel wallet unless applicable law requires another method. Refund eligibility is described in the Refund Policy.

7. Suspension and termination
We may suspend an order, number, or account to prevent fraud, comply with law, or enforce these terms. Where reasonable, we will explain the action through the support centre.

8. Disclaimers
Third-party providers and services can fail, change rules, or reject numbers. To the extent permitted by law, Vantel is not liable for a third-party service's decision about your number.

9. Operator details
Vantel is a trading name for the operator of this website. The operator's legal name, registration details, and registered address are available through the support centre. These terms are governed by the laws that apply to the operator's place of business unless mandatory consumer law requires otherwise.

10. Changes
We may update these terms. The date above shows the latest revision. Continuing to use the service after an update means you accept the revised terms.`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    body: `Last updated: 15 December 2026

1. What we collect
Account details: name, email address, hashed password, preferred language, and referral code. Order details: country, service category, number type, price, timestamps, and status history. Payment records: Stripe identifiers, amount, currency, and status. We do not store full card numbers. Support content: messages and any attachment you send. Security data: IP address, user agent, session records, audit logs, and optional two-factor authentication secrets.

2. How we use it
We use data to provide accounts, process orders, keep an auditable wallet ledger, send verification and password reset emails when email delivery is configured, answer support requests, prevent abuse, and meet legal obligations.

3. Phone numbers and OTP messages
A purchased number is shown only to the customer who owns the order and to authorised staff when needed for fulfilment. OTP message bodies are encrypted at rest and are automatically removed after a short operational retention period. Staff views do not display OTP codes.

4. Sharing
We share only what is necessary with infrastructure, payment, email, and number providers. Stripe processes card data on its own systems. Providers receive the data needed to reserve or manage a number. We do not sell personal data.

5. Security
Passwords use salted scrypt hashing. Sessions use random tokens stored as hashes in HTTP-only cookies. Sensitive order fields are encrypted with AES-256-GCM. Administrative actions are written to an audit log.

6. Retention
Account and ledger records are kept while your account is open and as required for tax, accounting, and dispute purposes. Expired OTP content and expired session records are removed periodically.

7. Your choices
You can update your profile in the dashboard. To request access, correction, or deletion of your account, contact us through the support centre. Some records may be retained where the law requires it.

8. Contact
Use the support centre in your dashboard for privacy requests. Vantel's operator details are available on request.`,
  },
  {
    slug: "refund-policy",
    title: "Refund Policy",
    body: `Last updated: 15 December 2026

1. Failed fulfilment
If a provider cannot supply a number after your wallet is debited, the order is marked Failed and the full price is returned to your wallet automatically. No request is needed.

2. Cancellation before a number is assigned
While an order is in "Waiting for provider", you can cancel it from the order page. The provider reservation is cancelled and the full price is returned to your wallet.

3. Active and completed numbers
Once a number is assigned and active, the provider has normally incurred a cost that cannot be recovered. You may submit a refund request from the order page. We review the provider status, usage, and the reason you give. An approved refund is credited to your wallet. A rejected request explains the reason and restores the order to its earlier status where possible.

4. What is not refundable
We normally do not refund a number that was delivered correctly and used, or where the only issue is that a third-party service refused the number. We do not promise acceptance by third-party services.

5. No card refunds through Vantel
Approved order refunds return to your Vantel wallet. Wallet top-ups are not automatically refundable. Withdrawals are not currently supported.

6. How to ask
Open the order in your dashboard, choose "Request refund", and give a clear reason. You can also contact support. Do not open a payment dispute before contacting us; it can slow down the review.

7. Time limits
Refund requests should be made within 7 days of activation or completion. We may still review older requests where required by law.`,
  },
  {
    slug: "acceptable-use-policy",
    title: "Acceptable Use Policy",
    body: `Last updated: 15 December 2026

This policy applies to every number, account, and support channel on Vantel.

1. Prohibited activity
You may not use Vantel to:
- break any law or regulation;
- commit fraud, impersonate a person, or deceive a business;
- send spam, run mass messaging, or harass anyone;
- create accounts in bulk or bypass a platform's verification limits;
- evade a ban, suspension, or restriction imposed by a third-party service;
- buy or use numbers to abuse emergency, financial, government, or identity services;
- upload malware, illegal content, or another person's private data;
- probe, scrape, overload, or bypass Vantel's security controls.

2. Third-party services
Service names on Vantel are use-case categories. We are not affiliated with those services and do not guarantee that they will accept a number. You must comply with their terms.

3. Number use
Do not share a purchased number publicly, resell it without permission, or use it in a way that causes complaints against the underlying provider. A number remains subject to release when its rental period ends.

4. Enforcement
We may reject, cancel, suspend, or close orders and accounts, and may withhold fraudulent balances, where we reasonably believe this policy has been breached. Serious cases may be reported to providers or authorities.

5. Reporting abuse
Use the support centre to report a number or account that breaks this policy. Include the order reference and specific facts.`,
  },
];
