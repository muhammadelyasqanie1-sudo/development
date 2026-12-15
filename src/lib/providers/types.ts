export type ProviderHealth = { status: "healthy" | "degraded" | "down"; error?: string };

export type ProviderOffer = {
  id: string;
  countryCode: string;
  serviceSlug: string;
  numberType: "temporary" | "rental";
  durationMinutes: number;
  priceMinor: number;
  currency: string;
  availableCount: number;
  limitations: string;
  externalRef: string | null;
};

export type ProviderOrder = {
  id: string;
  orderCode: string;
  status: string;
  countryCode: string;
  providerOrderId: string | null;
  phoneNumber: string | null;
  activatedAt: number | null;
  expiresAt: number | null;
};

export type AvailabilityResult = {
  available: boolean;
  quantity?: number;
  reason?: string;
};

export type ProviderReserveResult = {
  providerOrderId: string;
  status: "waiting_provider" | "active";
  phoneNumber?: string;
  providerStatus: string;
  message?: string;
};

export type StatusResult = {
  providerStatus: string;
  terminal?: "released" | "failed";
  message?: string;
};

export type ProviderMessage = {
  providerMessageId: string;
  sender: string;
  body: string;
  receivedAt: number;
};

export interface ProviderAdapter {
  readonly id: string;
  readonly name: string;
  isConfigured(): boolean;
  checkAvailability(offer: ProviderOffer): Promise<AvailabilityResult>;
  reserve(offer: ProviderOffer, order: ProviderOrder): Promise<ProviderReserveResult>;
  getStatus(order: ProviderOrder): Promise<StatusResult>;
  getMessages(order: ProviderOrder): Promise<ProviderMessage[]>;
  cancel(order: ProviderOrder): Promise<void>;
  release(order: ProviderOrder): Promise<void>;
  healthCheck(): Promise<ProviderHealth>;
}
