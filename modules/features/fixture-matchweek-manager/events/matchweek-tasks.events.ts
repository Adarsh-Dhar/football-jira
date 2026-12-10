import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchweekTaskEventNames =
  FIIXT_EVENT_NAMES.matchweekTasks;
export const createMatchweekTaskEvent =
  createDomainEventFactory(matchweekTaskEventNames);
