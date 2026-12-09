import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reportEventNames = ACADEMY_EVENT_NAMES.reports;
export const createReportEvent =
  createDomainEventFactory(reportEventNames);
