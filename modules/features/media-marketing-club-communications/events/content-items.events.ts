import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contentItemsEventNames = MKTG_EVENT_NAMES.contentItems;
export const createContentItemsEvent =
  createDomainEventFactory(contentItemsEventNames);
