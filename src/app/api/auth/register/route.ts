import { guardOrigin, handleApiError, jsonError, jsonOk, parseBody, getClientIp, rateLimitResponse } from "@/lib/api";
import { getDb, withTx } from "@/lib/db";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { generateReferralCode, hashPassword, uuid } from "@/lib/security";
import { createAuthToken } from "@/lib/tokens";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const ip = getClientIp(request);
    const ipLimit = rateLimit(`register:ip:${ip}`, 5, 60 * 60 * 1000);
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSec);

    const { data, error } = await parseBody(request, registerSchema);
    if (error) return error;

    const db = getDb();
    const email = data.email;
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: string } | undefined;
    const genericMessage =
      "If this email is new, your account is ready. Check your inbox for a verification link, then sign in.";

    if (existing) {
      // Do not reveal whether an email is registered.
      return jsonOk({ ok: true, message: genericMessage, emailConfigured: isEmailConfigured() }, 201);
    }

    let referrerId: string | null = null;
    const code = data.referralCode?.trim().toUpperCase();
    if (code) {
      const referrer = db.prepare("SELECT id FROM users WHERE referral_code = ?").get(code) as { id: string } | undefined;
      if (!referrer) return jsonError("INVALID_REFERRAL", "That referral code was not found. Remove it or check the code.", 422);
      referrerId = referrer.id;
    }

    const userId = `usr_${uuid()}`;
    const now = Date.now();
    withTx((tx) => {
      let referralCode = generateReferralCode();
      for (let i = 0; i < 5; i += 1) {
        const clash = tx.prepare("SELECT 1 AS x FROM users WHERE referral_code = ?").get(referralCode);
        if (!clash) break;
        referralCode = generateReferralCode();
      }
      tx.prepare(
        `INSERT INTO users (id, email, password_hash, name, role, status, referral_code, referred_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'customer', 'active', ?, ?, ?, ?)`,
      ).run(userId, email, hashPassword(data.password), data.name, referralCode, referrerId, now, now);
      tx.prepare("INSERT INTO wallets (user_id, balance_minor, currency, updated_at) VALUES (?, 0, 'USD', ?)").run(userId, now);
      if (referrerId && referrerId !== userId) {
        tx.prepare("INSERT INTO referrals (id, referrer_id, referred_user_id, status, created_at) VALUES (?, ?, ?, 'pending', ?)").run(
          `ref_${uuid()}`,
          referrerId,
          userId,
          now,
        );
      }
    });

    const token = createAuthToken(userId, "verify_email", 24 * 60 * 60 * 1000);
    const emailResult = await sendVerificationEmail(email, token);
    logAudit({ actorId: userId, actorRole: "customer", action: "user.registered", entityType: "user", entityId: userId, ip });

    return jsonOk(
      {
        ok: true,
        message: emailResult.ok
          ? genericMessage
          : `Your account is ready. Email delivery is not configured, so no verification link was sent. You can sign in now.`,
        emailConfigured: isEmailConfigured(),
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
