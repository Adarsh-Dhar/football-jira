import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const ordersEventNames = KIT_EVENT_NAMES.orders;
export const createOrdersEvent =
  createDomainEventFactory(ordersEventNames);
