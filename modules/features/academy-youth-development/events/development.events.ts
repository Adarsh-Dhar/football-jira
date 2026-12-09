import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const developmentEventNames = ACADEMY_EVENT_NAMES.development;
export const createDevelopmentEvent =
  createDomainEventFactory(developmentEventNames);
