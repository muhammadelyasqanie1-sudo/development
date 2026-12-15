import { DomainError } from "../errors";
import type {
  AvailabilityResult,
  ProviderAdapter,
  ProviderHealth,
  ProviderMessage,
  ProviderOffer,
  ProviderOrder,
  ReserveResult,
  StatusResult,
} from "./types";

const API_BASE = "https://api.twilio.com/2010-04-01";
const breaker = { failures: 0, openUntil: 0 };

type TwilioFetchOptions = { method?: string; retry?: boolean };

async function twilioFetch(path: string, options: TwilioFetchOptions = {}): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) {
    throw new DomainError("PROVIDER_NOT_CONFIGURED", "Twilio credentials are not configured.", 503);
  }
  if (Date.now() < breaker.openUntil) {
    throw new DomainError("PROVIDER_UNAVAILABLE", "Twilio is temporarily paused after repeated failures. Try again shortly.", 503);
  }

  const url = `${API_BASE}/Accounts/${encodeURIComponent(sid)}${path}`;
  const attempts = options.retry ? 2 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: options.method || "GET",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
      });
      const text = await response.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }
      if (response.ok || response.status === 404) {
        breaker.failures = 0;
        return { status: response.status, data };
      }
      if (response.status === 429 || response.status >= 500) {
        lastError = new DomainError("PROVIDER_UNAVAILABLE", `Twilio returned HTTP ${response.status}.`, 502);
        if (attempt + 1 < attempts) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          continue;
        }
      } else {
        // Client errors (bad request, auth failure) should not be retried.
        const message =
          typeof data?.message === "string" ? data.message : `Twilio rejected the request (HTTP ${response.status}).`;
        breaker.failures += 1;
        if (breaker.failures >= 3) breaker.openUntil = Date.now() + 30_000;
        throw new DomainError(
          response.status === 401 || response.status === 403 ? "PROVIDER_AUTH_FAILED" : "PROVIDER_REJECTED",
          message,
          502,
        );
      }
    } catch (error) {
      if (error instanceof DomainError) {
        if (error.code === "PROVIDER_REJECTED" || error.code === "PROVIDER_AUTH_FAILED") throw error;
      }
      lastError = error;
      if (attempt + 1 < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }
    }
  }

  breaker.failures += 1;
  if (breaker.failures >= 3) breaker.openUntil = Date.now() + 30_000;
  if (lastError instanceof DomainError) throw lastError;
  throw new DomainError("PROVIDER_UNAVAILABLE", "Twilio could not be reached. Try again shortly.", 503);
}

function listFrom(data: Record<string, unknown> | null, key: string): Record<string, unknown>[] {
  const value = data?.[key];
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

export const twilioProvider: ProviderAdapter = {
  id: "twilio",
  name: "Twilio Programmable Numbers",

  isConfigured() {
    return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
  },

  async checkAvailability(offer: ProviderOffer): Promise<AvailabilityResult> {
    if (!this.isConfigured()) return { available: false, reason: "Twilio is not configured." };
    const country = encodeURIComponent(offer.countryCode.toUpperCase());
    const { status, data } = await twilioFetch(
      `/AvailablePhoneNumbers/${country}/Local.json?SmsEnabled=true&Limit=5`,
      { retry: true },
    );
    if (status === 404) {
      return { available: false, reason: "Twilio does not list local SMS numbers for this country." };
    }
    const numbers = listFrom(data, "available_phone_numbers");
    if (numbers.length === 0) return { available: false, reason: "No SMS-capable Twilio numbers are currently available." };
    return { available: true, quantity: numbers.length };
  },

  async reserve(offer: ProviderOffer, order: ProviderOrder): Promise<ReserveResult> {
    if (!this.isConfigured()) throw new DomainError("PROVIDER_NOT_CONFIGURED", "Twilio is not configured.", 503);
    const country = encodeURIComponent(offer.countryCode.toUpperCase());
    const search = await twilioFetch(`/AvailablePhoneNumbers/${country}/Local.json?SmsEnabled=true&Limit=1`, {
      retry: true,
    });
    if (search.status === 404 || listFrom(search.data, "available_phone_numbers").length === 0) {
      throw new DomainError("NO_INVENTORY", "Twilio has no SMS-capable numbers in this country right now.", 409);
    }
    const phoneNumber = String(listFrom(search.data, "available_phone_numbers")[0].phone_number || "");
    if (!phoneNumber) throw new DomainError("NO_INVENTORY", "Twilio did not return a purchasable number.", 409);

    // A purchase is never retried automatically: a timeout can still create a number.
    const body = new URLSearchParams({
      PhoneNumber: phoneNumber,
      FriendlyName: `Vantel ${order.orderCode}`.slice(0, 64),
    });
    const created = await fetch(
      `${API_BASE}/Accounts/${encodeURIComponent(process.env.TWILIO_ACCOUNT_SID || "")}/IncomingPhoneNumbers.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body,
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      },
    ).catch(() => null);
    if (!created || !created.ok) {
      breaker.failures += 1;
      if (breaker.failures >= 3) breaker.openUntil = Date.now() + 30_000;
      throw new DomainError("PROVIDER_REJECTED", "Twilio did not complete the number purchase.", 502);
    }
    const data = (await created.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data?.sid) throw new DomainError("PROVIDER_REJECTED", "Twilio returned an unexpected purchase response.", 502);
    breaker.failures = 0;
    return {
      providerOrderId: String(data.sid),
      status: "active",
      phoneNumber: String(data.phone_number || phoneNumber),
      providerStatus: `twilio:${String(data.status || "in-use")}`,
      message: "Twilio reserved the number and it is now active.",
    };
  },

  async getStatus(order: ProviderOrder): Promise<StatusResult> {
    if (!order.providerOrderId) return { providerStatus: "unknown" };
    const { status, data } = await twilioFetch(`/IncomingPhoneNumbers/${encodeURIComponent(order.providerOrderId)}.json`, {
      retry: true,
    });
    if (status === 404) return { providerStatus: "released", terminal: "released" };
    return { providerStatus: `twilio:${String(data?.status || "unknown")}` };
  },

  async getMessages(order: ProviderOrder): Promise<ProviderMessage[]> {
    if (!order.phoneNumber || !order.providerOrderId) return [];
    const since = (order.activatedAt || 0) - 60_000;
    const { status, data } = await twilioFetch(`/Messages.json?To=${encodeURIComponent(order.phoneNumber)}&PageSize=20`, {
      retry: true,
    });
    if (status === 404) return [];
    const result: ProviderMessage[] = [];
    for (const message of listFrom(data, "messages")) {
      const direction = String(message.direction || "");
      if (direction !== "inbound" && direction !== "incoming") continue;
      const receivedAt = Date.parse(String(message.date_created || "")) || Date.now();
      if (receivedAt < since) continue;
      const body = String(message.body || "");
      if (!body) continue;
      result.push({
        providerMessageId: String(message.sid || `${receivedAt}`),
        sender: String(message.from || "unknown"),
        body,
        receivedAt,
      });
    }
    return result;
  },

  async cancel(order: ProviderOrder): Promise<void> {
    await this.release(order);
  },

  async release(order: ProviderOrder): Promise<void> {
    if (!order.providerOrderId) return;
    const { status } = await twilioFetch(`/IncomingPhoneNumbers/${encodeURIComponent(order.providerOrderId)}.json`, {
      method: "DELETE",
      retry: true,
    });
    if (status >= 400 && status !== 404) {
      throw new DomainError("PROVIDER_RELEASE_FAILED", "Twilio did not release the number.", 502);
    }
  },

  async healthCheck(): Promise<ProviderHealth> {
    try {
      const { status } = await twilioFetch(".json", { retry: false });
      return status === 200 ? { status: "healthy" } : { status: "degraded", error: `HTTP ${status}` };
    } catch (error) {
      return { status: "down", error: error instanceof Error ? error.message : "Unknown error" };
    }
  },
};
