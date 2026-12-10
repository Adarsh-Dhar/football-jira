import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchdaySquadEventNames =
  FIIXT_EVENT_NAMES.matchdaySquads;
export const createMatchdaySquadEvent =
  createDomainEventFactory(matchdaySquadEventNames);
