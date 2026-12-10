import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const exemptionsEventNames = DISC_EVENT_NAMES.exemptions;
export const createExemptionsEvent =
  createDomainEventFactory(exemptionsEventNames);
