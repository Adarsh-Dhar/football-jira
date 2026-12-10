import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const coachAssignmentEventNames =
  COACH_EVENT_NAMES.coachAssignments;
export const createCoachAssignmentEvent =
  createDomainEventFactory(coachAssignmentEventNames);
