import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const itemsEventNames = KIT_EVENT_NAMES.items;
export const createItemsEvent =
  createDomainEventFactory(itemsEventNames);
