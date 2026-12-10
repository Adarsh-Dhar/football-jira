import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchdayCoverEventNames = MEDP_EVENT_NAMES.matchdayCover;
export const createMatchdayCoverEvent =
  createDomainEventFactory(matchdayCoverEventNames);
