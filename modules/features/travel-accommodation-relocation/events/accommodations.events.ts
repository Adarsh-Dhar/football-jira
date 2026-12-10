import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const accommodationsEventNames = ACCOM_EVENT_NAMES.accommodations;
export const createAccommodationsEvent =
  createDomainEventFactory(accommodationsEventNames);
