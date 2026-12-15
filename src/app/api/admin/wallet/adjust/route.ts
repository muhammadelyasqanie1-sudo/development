import { getClientIp, handleApiError, jsonOk, parseBody, rateLimitResponse, requireAdminApi } from "@/lib/api";
import { writeAudit } from "@/lib/audit";
import { withTx } from "@/lib/db";
import { DomainError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { uuid } from "@/lib/security";
import { adminWalletAdjustSchema } from "@/lib/validation";
import { creditWalletTx, debitWalletTx } from "@/lib/wallet";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const limit = rateLimit(`admin:wallet:${session.id}`, 60, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, adminWalletAdjustSchema);
    if (parsed.error) return parsed.error;
    const { userId, amountMinor, reason } = parsed.data;
    const ip = getClientIp(request);
    const result = withTx((tx) => {
      const user = tx.prepare("SELECT id FROM users WHERE id = ?").get(userId);
      if (!user) throw new DomainError("USER_NOT_FOUND", "User was not found.", 404);
      const reference = `adjust:${uuid()}`;
      const input = {
        userId,
        amountMinor: Math.abs(amountMinor),
        type: "adjustment" as const,
        reference,
        description: `Audited balance adjustment: ${reason}`,
        createdBy: session.id,
        metadata: { reason, adminId: session.id },
      };
      const ledger = amountMinor > 0 ? creditWalletTx(tx, input) : debitWalletTx(tx, input);
      writeAudit(tx, {
        actorId: session.id,
        actorRole: session.role,
        action: "admin.wallet.adjustment",
        entityType: "wallet",
        entityId: userId,
        metadata: { amountMinor, reason, reference, balanceAfterMinor: ledger.balanceAfterMinor },
        ip,
      });
      return ledger;
    });
    return jsonOk({ ok: true, balanceAfterMinor: result.balanceAfterMinor, transactionId: result.transactionId });
  } catch (error) {
    return handleApiError(error);
  }
}
