import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const scoutingAssignmentsEventNames = RECRUIT_EVENT_NAMES.scoutingAssignments;
export const createScoutingAssignmentsEvent =
  createDomainEventFactory(scoutingAssignmentsEventNames);
