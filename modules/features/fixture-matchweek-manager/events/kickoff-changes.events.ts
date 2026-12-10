import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const kickoffChangeEventNames =
  FIIXT_EVENT_NAMES.kickoffChanges;
export const createKickoffChangeEvent =
  createDomainEventFactory(kickoffChangeEventNames);
