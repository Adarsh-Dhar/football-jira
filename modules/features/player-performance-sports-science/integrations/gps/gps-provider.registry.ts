import type { GpsDataProvider } from "./gps-provider.port.ts";
import { DisabledGpsProvider } from "./gps-provider.port.ts";

/**
 * Provider registry. Real vendor adapters register themselves here
 * at construction time; the default registry ships only disabled
 * adapters so the sync service can enumerate capabilities without
 * pretending any vendor is connected.
 */
const registry = new Map<string, () => GpsDataProvider>();

export function registerGpsProvider(
  name: string,
  factory: () => GpsDataProvider,
) {
  registry.set(name, factory);
}

export function getGpsProvider(name: string): GpsDataProvider | undefined {
  const factory = registry.get(name);
  return factory ? factory() : undefined;
}

export function listGpsProviders(): string[] {
  return [...registry.keys()];
}

// Disabled placeholders for the vendors named in the specification.
// They document intent and give operators a stable provider key;
// replacing them with real adapters requires no database or UI
// changes.
registerGpsProvider("catapult", () => new DisabledGpsProvider("catapult"));
registerGpsProvider("statsports", () => new DisabledGpsProvider("statsports"));
registerGpsProvider("playermaker", () => new DisabledGpsProvider("playermaker"));
