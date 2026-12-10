import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchOfficialsEventNames = COMP_EVENT_NAMES.matchOfficials;
export const createMatchOfficialsEvent =
  createDomainEventFactory(matchOfficialsEventNames);
