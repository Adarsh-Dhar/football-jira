import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface IntegrationSyncEffects {
  startSync(event: AcademyDomainEvent): Promise<void>;
  processWebhook(event: AcademyDomainEvent): Promise<void>;
}

export function registerIntegrationSyncHandlers(
  registry: EventRegistry,
  effects: IntegrationSyncEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.integrations.syncRequested,
      effects.startSync,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.integrations.webhookReceived,
      effects.processWebhook,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
