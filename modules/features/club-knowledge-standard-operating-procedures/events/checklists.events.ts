import { SOP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const checklistsEventNames = SOP_EVENT_NAMES.checklists;
export const createChecklistsEvent =
  createDomainEventFactory(checklistsEventNames);
