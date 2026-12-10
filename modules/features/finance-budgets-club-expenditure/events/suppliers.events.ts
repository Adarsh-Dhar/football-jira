import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const suppliersEventNames = FIN_EVENT_NAMES.suppliers;
export const createSuppliersEvent =
  createDomainEventFactory(suppliersEventNames);
