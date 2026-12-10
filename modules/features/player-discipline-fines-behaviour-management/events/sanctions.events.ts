import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sanctionsEventNames = DISC_EVENT_NAMES.sanctions;
export const createSanctionsEvent =
  createDomainEventFactory(sanctionsEventNames);
