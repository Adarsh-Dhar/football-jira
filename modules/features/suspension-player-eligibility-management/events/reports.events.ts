import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reportNames = ELIG_EVENT_NAMES.reports;
export const createReportEvent =
  createDomainEventFactory(reportNames);
