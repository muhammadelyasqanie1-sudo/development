import { getClientIp, guardOrigin, handleApiError, jsonOk, parseBody, rateLimitResponse } from "@/lib/api";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { createAuthToken } from "@/lib/tokens";
import { getUserByEmail } from "@/lib/users";
import { forgotPasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const ip = getClientIp(request);
    const ipLimit = rateLimit(`forgot:ip:${ip}`, 6, 15 * 60 * 1000);
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSec);
    const { data, error } = await parseBody(request, forgotPasswordSchema);
    if (error) return error;
    const emailLimit = rateLimit(`forgot:email:${data.email}`, 3, 15 * 60 * 1000);
    if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterSec);

    const user = getUserByEmail(data.email);
    if (user && user.status === "active") {
      const token = createAuthToken(user.id, "reset_password", 60 * 60 * 1000);
      await sendPasswordResetEmail(user.email, token);
    }
    // Same response for every email to prevent account enumeration.
    return jsonOk({
      ok: true,
      emailConfigured: isEmailConfigured(),
      message: "If that email has an account, a password reset link has been sent. Check your inbox.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
