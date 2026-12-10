import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const investigationsEventNames = ETHICS_EVENT_NAMES.investigations;
export const createInvestigationsEvent =
  createDomainEventFactory(investigationsEventNames);
