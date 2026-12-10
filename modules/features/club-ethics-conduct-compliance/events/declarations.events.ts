import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const declarationsEventNames = ETHICS_EVENT_NAMES.declarations;
export const createDeclarationsEvent =
  createDomainEventFactory(declarationsEventNames);
