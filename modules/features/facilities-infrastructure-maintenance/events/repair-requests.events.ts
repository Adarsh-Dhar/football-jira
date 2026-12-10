import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const repairRequestsEventNames = FAC_EVENT_NAMES.repairRequests;
export const createRepairRequestsEvent =
  createDomainEventFactory(repairRequestsEventNames);
