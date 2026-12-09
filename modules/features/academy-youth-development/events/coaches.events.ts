import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const coachEventNames = ACADEMY_EVENT_NAMES.coaches;
export const createCoachEvent =
  createDomainEventFactory(coachEventNames);
