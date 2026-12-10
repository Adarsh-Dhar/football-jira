import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const safeguardingCasesEventNames = ETHICS_EVENT_NAMES.safeguardingCases;
export const createSafeguardingCasesEvent =
  createDomainEventFactory(safeguardingCasesEventNames);
