import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const raciAssignmentsEventNames = GOV_EVENT_NAMES.raciAssignments;
export const createRaciAssignmentsEvent =
  createDomainEventFactory(raciAssignmentsEventNames);
