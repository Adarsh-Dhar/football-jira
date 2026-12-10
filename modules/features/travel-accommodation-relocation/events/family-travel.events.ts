import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const familyTravelEventNames = ACCOM_EVENT_NAMES.familyTravel;
export const createFamilyTravelEvent =
  createDomainEventFactory(familyTravelEventNames);
