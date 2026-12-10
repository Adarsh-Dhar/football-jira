import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const transferWindowEventNames = CTR_EVENT_NAMES.transferWindows;
export const createTransferWindowEvent =
  createDomainEventFactory(transferWindowEventNames);
