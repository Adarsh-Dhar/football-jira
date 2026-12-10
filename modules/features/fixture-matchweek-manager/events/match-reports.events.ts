import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchReportEventNames = FIIXT_EVENT_NAMES.matchReports;
export const createMatchReportEvent =
  createDomainEventFactory(matchReportEventNames);
