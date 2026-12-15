import { DomainError } from "../errors";
import { manualProvider } from "./manual";
import { twilioProvider } from "./twilio";
import type { ProviderAdapter } from "./types";

export type * from "./types";

const adapters: Record<string, ProviderAdapter> = {
  manual: manualProvider,
  twilio: twilioProvider,
};

export const PROVIDER_IDS = Object.keys(adapters);

export function getProviderAdapter(id: string): ProviderAdapter {
  const adapter = adapters[id];
  if (!adapter) throw new DomainError("UNKNOWN_PROVIDER", "The selected provider is not supported.", 400);
  return adapter;
}

export function isProviderConfigured(id: string): boolean {
  const adapter = adapters[id];
  return Boolean(adapter?.isConfigured());
}

export function providerReadiness(): Record<string, boolean> {
  return Object.fromEntries(Object.keys(adapters).map((id) => [id, adapters[id].isConfigured()]));
}
