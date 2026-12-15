import { getSession } from "@/lib/auth";
import { jsonOk } from "@/lib/api";
import { getUserById, serializeUser } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonOk({ user: null, csrfToken: null });
  const user = getUserById(session.id);
  if (!user) return jsonOk({ user: null, csrfToken: null });
  return jsonOk({ user: serializeUser(user), csrfToken: session.csrfToken });
}
