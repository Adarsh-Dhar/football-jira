import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchweekEventNames = FIIXT_EVENT_NAMES.matchweeks;
export const createMatchweekEvent =
  createDomainEventFactory(matchweekEventNames);
