import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const integrityReportsEventNames = ETHICS_EVENT_NAMES.integrityReports;
export const createIntegrityReportsEvent =
  createDomainEventFactory(integrityReportsEventNames);
