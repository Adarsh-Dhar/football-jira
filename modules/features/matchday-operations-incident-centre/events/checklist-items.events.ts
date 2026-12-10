import { MDAY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const checklistItemsEventNames = MDAY_EVENT_NAMES.checklistItems;
export const createChecklistItemsEvent =
  createDomainEventFactory(checklistItemsEventNames);
