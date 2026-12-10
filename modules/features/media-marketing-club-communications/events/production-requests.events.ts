import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const productionRequestsEventNames = MKTG_EVENT_NAMES.productionRequests;
export const createProductionRequestsEvent =
  createDomainEventFactory(productionRequestsEventNames);
