import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const cateringOrdersEventNames = NUTR_EVENT_NAMES.cateringOrders;
export const createCateringOrdersEvent =
  createDomainEventFactory(cateringOrdersEventNames);
