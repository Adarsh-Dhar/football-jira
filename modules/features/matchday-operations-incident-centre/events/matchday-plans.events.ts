import { MDAY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchdayPlansEventNames = MDAY_EVENT_NAMES.matchdayPlans;
export const createMatchdayPlansEvent =
  createDomainEventFactory(matchdayPlansEventNames);
