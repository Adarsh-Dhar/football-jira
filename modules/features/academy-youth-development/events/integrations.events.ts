import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const integrationEventNames = ACADEMY_EVENT_NAMES.integrations;
export const createIntegrationEvent =
  createDomainEventFactory(integrationEventNames);
