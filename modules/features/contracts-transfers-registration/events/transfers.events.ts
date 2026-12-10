import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const transferEventNames = CTR_EVENT_NAMES.transfers;
export const createTransferEvent =
  createDomainEventFactory(transferEventNames);
