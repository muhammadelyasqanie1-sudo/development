import { cookies } from "next/headers";
import { guardOrigin, handleApiError, jsonOk, parseBody } from "@/lib/api";
import { localeSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const { data, error } = await parseBody(request, localeSchema);
    if (error) return error;
    const store = await cookies();
    store.set("vantel_locale", data.locale, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
    });
    return jsonOk({ locale: data.locale });
  } catch (error) {
    return handleApiError(error);
  }
}
