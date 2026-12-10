import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const laundryBatchesEventNames = KIT_EVENT_NAMES.laundryBatches;
export const createLaundryBatchesEvent =
  createDomainEventFactory(laundryBatchesEventNames);
