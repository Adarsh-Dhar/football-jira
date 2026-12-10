import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchdayKitPlansEventNames = KIT_EVENT_NAMES.matchdayKitPlans;
export const createMatchdayKitPlansEvent =
  createDomainEventFactory(matchdayKitPlansEventNames);
