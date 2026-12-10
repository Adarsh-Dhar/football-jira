import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const facilitiesEventNames = FAC_EVENT_NAMES.facilities;
export const createFacilitiesEvent =
  createDomainEventFactory(facilitiesEventNames);
