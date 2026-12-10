import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const incidentsEventNames = DISC_EVENT_NAMES.incidents;
export const createIncidentsEvent =
  createDomainEventFactory(incidentsEventNames);
