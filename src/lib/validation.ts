import { z } from "zod";

const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(200, "Password is too long.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
  referralCode: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(200),
  totp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.").optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

export const verifyEmailSchema = z.object({ token: z.string().min(20).max(200) });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
});

export const profileSchema = z.object({ name: z.string().trim().min(2).max(80) });

export const twofaEnableSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.") });
export const twofaDisableSchema = z.object({ password: z.string().min(1).max(200) });

export const localeSchema = z.object({ locale: z.enum(["en", "fa", "prs", "ps", "ar"]) });

export const depositSchema = z.object({
  amountMinor: z.number().int().min(500, "Minimum deposit is $5.00.").max(100000, "Maximum deposit is $1,000.00."),
  idempotencyKey: z.string().min(8).max(100),
});

export const orderCreateSchema = z.object({
  offerId: z.string().min(8).max(64),
  idempotencyKey: z.string().min(8).max(100),
  expectedPriceMinor: z.number().int().min(0).optional(),
});

export const refreshSchema = z.object({}).optional();

export const refundRequestSchema = z.object({
  reason: z.string().trim().min(10, "Give at least 10 characters of detail.").max(1000),
});

export const cancelOrderSchema = z.object({}).optional();

export const testimonialSchema = z.object({
  orderId: z.string().min(8).max(64),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(1000),
});

const baseAttachmentSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"]),
  sizeBytes: z.number().int().min(1).max(2 * 1024 * 1024),
  dataBase64: z.string().min(1).max(2_900_000),
});

export const ticketCreateSchema = z.object({
  subject: z.string().trim().min(4).max(120),
  category: z.enum(["account", "payment", "order", "number", "refund", "other"]),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  body: z.string().trim().min(10, "Describe the issue in at least 10 characters.").max(5000),
  attachment: baseAttachmentSchema.optional(),
});

export const ticketReplySchema = z.object({
  body: z.string().trim().min(1).max(5000),
  attachment: baseAttachmentSchema.optional(),
});

export const adminTicketUpdateSchema = z.object({
  status: z.enum(["open", "in_progress", "waiting_customer", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  reply: z.string().trim().max(5000).optional(),
});

export const adminUserActionSchema = z.object({
  action: z.enum(["suspend", "activate", "role", "verify_email"]),
  role: z.enum(["customer", "support", "admin"]).optional(),
  reason: z.string().trim().max(500).optional(),
});

export const adminWalletAdjustSchema = z.object({
  userId: z.string().min(8).max(64),
  amountMinor: z.number().int().refine((n) => n !== 0, "Amount cannot be zero.").refine((n) => Math.abs(n) <= 1_000_000, "Adjustment is too large."),
  reason: z.string().trim().min(5, "Give a clear audit reason.").max(500),
});

export const countrySchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Use a 2-letter country code."),
  name: z.string().trim().min(2).max(80),
  dialCode: z.string().trim().regex(/^\+\d{1,4}$/, "Use a dial code such as +1."),
  flag: z.string().trim().min(1).max(8),
  region: z.string().trim().min(2).max(60),
  description: z.string().trim().max(1000).default(""),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(100),
});

export const serviceSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,50}$/, "Use lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10).max(1000),
  icon: z.string().trim().min(2).max(40).default("message-square"),
  brandColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color such as #6558F5."),
  restrictions: z.string().trim().max(1500).default(""),
  terms: z.string().trim().max(3000).default(""),
  active: z.boolean().default(true),
  popularity: z.number().int().min(0).max(100000).default(0),
});

export const offerCreateSchema = z.object({
  countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  serviceSlug: z.string().trim().min(2).max(50),
  providerId: z.enum(["manual", "twilio"]),
  numberType: z.enum(["temporary", "rental"]),
  durationMinutes: z.number().int().min(15, "Minimum duration is 15 minutes.").max(129600, "Maximum duration is 90 days."),
  priceMinor: z.number().int().min(1, "Price must be at least $0.01.").max(1_000_000),
  costMinor: z.number().int().min(0).max(1_000_000).default(0),
  availableCount: z.number().int().min(0).max(100000).default(0),
  status: z.enum(["active", "paused"]).default("active"),
  limitations: z.string().trim().max(1000).default(""),
  externalRef: z.string().trim().max(200).optional().or(z.literal("")),
});

export const offerUpdateSchema = z.object({
  priceMinor: z.number().int().min(1).max(1_000_000).optional(),
  costMinor: z.number().int().min(0).max(1_000_000).optional(),
  availableCount: z.number().int().min(0).max(100000).optional(),
  status: z.enum(["active", "paused"]).optional(),
  limitations: z.string().trim().max(1000).optional(),
  externalRef: z.string().trim().max(200).optional().or(z.literal("")),
  durationMinutes: z.number().int().min(15).max(129600).optional(),
  providerId: z.enum(["manual", "twilio"]).optional(),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(60).default("General"),
  sortOrder: z.number().int().min(0).max(9999).default(100),
  published: z.boolean().default(true),
});

export const legalSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(20).max(30000),
});

export const settingsSchema = z.object({
  site_name: z.string().trim().min(1).max(60).optional(),
  announcement: z.string().trim().max(500).optional(),
  support_email: z.string().trim().max(254).optional(),
  referral_enabled: z.enum(["0", "1"]).optional(),
  referral_reward_minor: z.string().regex(/^\d{1,6}$/, "Use whole cents, for example 100 for $1.00.").optional(),
  maintenance_mode: z.enum(["0", "1"]).optional(),
  max_active_orders_per_user: z.string().regex(/^\d{1,3}$/).optional(),
});

export const assignNumberSchema = z.object({
  phoneNumber: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Enter a valid phone number with country code."),
  note: z.string().trim().max(500).optional(),
});

export const manualMessageSchema = z.object({
  sender: z.string().trim().min(2).max(80),
  body: z.string().trim().min(1).max(2000),
});

export const adminOrderActionSchema = z.object({
  action: z.enum(["complete", "fail", "release"]),
  note: z.string().trim().max(500).optional(),
});

export const refundDecisionSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional(),
});

export const providerUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  action: z.enum(["health"]).optional(),
});

export const testimonialModerationSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});
