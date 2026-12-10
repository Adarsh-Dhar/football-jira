import { SEC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const risksEventNames = SEC_EVENT_NAMES.risks;
export const createRisksEvent =
  createDomainEventFactory(risksEventNames);
