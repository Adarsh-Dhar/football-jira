import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reportsEventNames = DISC_EVENT_NAMES.reports;
export const createReportsEvent =
  createDomainEventFactory(reportsEventNames);
