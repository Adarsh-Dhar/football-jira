import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const relocationAssistanceEventNames = WELF_EVENT_NAMES.relocationAssistance;
export const createRelocationAssistanceEvent =
  createDomainEventFactory(relocationAssistanceEventNames);
