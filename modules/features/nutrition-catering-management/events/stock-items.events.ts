import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const stockItemsEventNames = NUTR_EVENT_NAMES.stockItems;
export const createStockItemsEvent =
  createDomainEventFactory(stockItemsEventNames);
