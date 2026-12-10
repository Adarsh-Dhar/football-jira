import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const stockLevelsEventNames = KIT_EVENT_NAMES.stockLevels;
export const createStockLevelsEvent =
  createDomainEventFactory(stockLevelsEventNames);
