import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const performanceReportsEventNames = MKTG_EVENT_NAMES.performanceReports;
export const createPerformanceReportsEvent =
  createDomainEventFactory(performanceReportsEventNames);
