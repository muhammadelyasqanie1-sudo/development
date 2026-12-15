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

/**
 * Manual fulfilment is a real workflow: an administrator buys the number from a
 * verified external source and assigns it to the order. It never invents stock;
 * the available count is the number of units an administrator has explicitly
 * recorded.
 */
export const manualProvider: ProviderAdapter = {
  id: "manual",
  name: "Vantel Manual Fulfilment",

  isConfigured() {
    return true;
  },

  async checkAvailability(offer: ProviderOffer): Promise<AvailabilityResult> {
    if (offer.availableCount <= 0) {
      return { available: false, reason: "No verified units are recorded for this offer." };
    }
    return { available: true, quantity: offer.availableCount };
  },

  async reserve(offer: ProviderOffer, order: ProviderOrder): Promise<ReserveResult> {
    if (offer.availableCount <= 0) {
      throw new DomainError("NO_INVENTORY", "This offer has no verified stock left.", 409);
    }
    return {
      providerOrderId: `manual:${order.orderCode}`,
      status: "waiting_provider",
      providerStatus: "awaiting_admin_fulfilment",
      message: "Payment received. An administrator will assign the verified number.",
    };
  },

  async getStatus(order: ProviderOrder): Promise<StatusResult> {
    return { providerStatus: order.status === "active" ? "fulfilled_manually" : "awaiting_admin_fulfilment" };
  },

  async getMessages(): Promise<ProviderMessage[]> {
    return [];
  },

  async cancel(): Promise<void> {
    // Nothing external to cancel.
  },

  async release(): Promise<void> {
    // Nothing external to release.
  },

  async healthCheck(): Promise<ProviderHealth> {
    return { status: "healthy" };
  },
};
