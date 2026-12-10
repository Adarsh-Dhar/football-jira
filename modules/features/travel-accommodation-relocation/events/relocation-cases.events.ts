import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const relocationCasesEventNames = ACCOM_EVENT_NAMES.relocationCases;
export const createRelocationCasesEvent =
  createDomainEventFactory(relocationCasesEventNames);
