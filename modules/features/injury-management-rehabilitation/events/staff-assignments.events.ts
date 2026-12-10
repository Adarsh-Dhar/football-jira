import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const staffAssignmentEventNames = INJURY_EVENT_NAMES.staffAssignments;
export const createStaffAssignmentEvent =
  createDomainEventFactory(staffAssignmentEventNames);
