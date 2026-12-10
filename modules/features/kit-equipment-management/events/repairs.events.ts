import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const repairsEventNames = KIT_EVENT_NAMES.repairs;
export const createRepairsEvent =
  createDomainEventFactory(repairsEventNames);
