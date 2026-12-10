import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const suppliesEventNames = MEDP_EVENT_NAMES.supplies;
export const createSupplyEvent =
  createDomainEventFactory(suppliesEventNames);
