import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const grievancesEventNames = HR_EVENT_NAMES.grievances;
export const createGrievancesEvent =
  createDomainEventFactory(grievancesEventNames);
