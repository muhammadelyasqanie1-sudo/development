import { destroyCurrentSession } from "@/lib/auth";
import { handleApiError, jsonOk, requireApiUser } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { error } = await requireApiUser(request);
    if (error) return error;
    await destroyCurrentSession();
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
