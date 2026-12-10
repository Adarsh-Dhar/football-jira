import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const transfersEventNames = LOGI_EVENT_NAMES.transfers;
export const createTransfersEvent =
  createDomainEventFactory(transfersEventNames);
