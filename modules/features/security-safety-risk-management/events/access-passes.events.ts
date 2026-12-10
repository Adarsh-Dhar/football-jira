import { SEC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const accessPassesEventNames = SEC_EVENT_NAMES.accessPasses;
export const createAccessPassesEvent =
  createDomainEventFactory(accessPassesEventNames);
