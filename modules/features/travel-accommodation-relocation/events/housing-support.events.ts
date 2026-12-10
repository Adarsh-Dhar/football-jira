import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const housingSupportEventNames = ACCOM_EVENT_NAMES.housingSupport;
export const createHousingSupportEvent =
  createDomainEventFactory(housingSupportEventNames);
