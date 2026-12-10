import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const roleAssignmentsEventNames = GOV_EVENT_NAMES.roleAssignments;
export const createRoleAssignmentsEvent =
  createDomainEventFactory(roleAssignmentsEventNames);
