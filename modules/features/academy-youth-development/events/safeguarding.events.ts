import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const safeguardingEventNames = ACADEMY_EVENT_NAMES.safeguarding;
export const createSafeguardingEvent =
  createDomainEventFactory(safeguardingEventNames);
