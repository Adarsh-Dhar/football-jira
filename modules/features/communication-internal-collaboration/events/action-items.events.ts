import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const actionItemsEventNames = COMMS_EVENT_NAMES.actionItems;
export const createActionItemsEvent =
  createDomainEventFactory(actionItemsEventNames);
