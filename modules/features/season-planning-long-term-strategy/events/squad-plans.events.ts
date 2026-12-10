import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const squadPlansEventNames = SEASON_EVENT_NAMES.squadPlans;
export const createSquadPlansEvent =
  createDomainEventFactory(squadPlansEventNames);
