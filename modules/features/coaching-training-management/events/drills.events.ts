import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const drillEventNames = COACH_EVENT_NAMES.drills;
export const createDrillEvent =
  createDomainEventFactory(drillEventNames);
