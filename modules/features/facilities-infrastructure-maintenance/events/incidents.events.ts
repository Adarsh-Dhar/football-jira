import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const incidentsEventNames = FAC_EVENT_NAMES.incidents;
export const createIncidentsEvent =
  createDomainEventFactory(incidentsEventNames);
