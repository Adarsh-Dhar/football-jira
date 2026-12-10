import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const whistleblowingReportsEventNames = ETHICS_EVENT_NAMES.whistleblowingReports;
export const createWhistleblowingReportsEvent =
  createDomainEventFactory(whistleblowingReportsEventNames);
