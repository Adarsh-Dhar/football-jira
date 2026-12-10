import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const grievancesEventNames = WELF_EVENT_NAMES.grievances;
export const createGrievancesEvent =
  createDomainEventFactory(grievancesEventNames);
