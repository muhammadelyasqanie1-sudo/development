import { handleApiError, jsonError, jsonOk, rateLimitResponse, requireApiUser } from "@/lib/api";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { createAuthToken } from "@/lib/tokens";
import { getUserById } from "@/lib/users";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    if (session.emailVerifiedAt) return jsonError("ALREADY_VERIFIED", "Your email address is already verified.", 409);
    const limit = rateLimit(`resend-verify:user:${session.id}`, 3, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const user = getUserById(session.id);
    if (!user) return jsonError("NOT_FOUND", "Account not found.", 404);
    const token = createAuthToken(user.id, "verify_email", 24 * 60 * 60 * 1000);
    const result = await sendVerificationEmail(user.email, token);
    return jsonOk({
      ok: result.ok,
      emailConfigured: isEmailConfigured(),
      message: result.ok
        ? "A new verification link was sent. Check your inbox."
        : "Email delivery is not configured, so the link could not be sent. Ask an administrator to verify your account.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
