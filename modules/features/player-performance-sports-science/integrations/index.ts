export * from "./performance/ports.ts";

import type { SportsScienceDataPort } from "./performance/ports.ts";
import { UnconfiguredSportsScienceProvider } from "./performance/ports.ts";

/**
 * Integration factory. Returns the unconfigured provider
 * adapters until vendor credentials/contracts are supplied
 * via environment configuration.
 */
export function createSportsScienceProvider(): SportsScienceDataPort {
  return new UnconfiguredSportsScienceProvider();
}
