import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const purchaseRequestsEventNames = FIN_EVENT_NAMES.purchaseRequests;
export const createPurchaseRequestsEvent =
  createDomainEventFactory(purchaseRequestsEventNames);
