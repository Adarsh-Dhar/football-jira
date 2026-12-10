import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reputationIncidentsEventNames = PPR_EVENT_NAMES.reputationIncidents;
export const createReputationIncidentsEvent =
  createDomainEventFactory(reputationIncidentsEventNames);
