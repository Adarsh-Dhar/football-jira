import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchSummaryEventNames = PERF_EVENT_NAMES.matchSummaries;
export const createMatchSummaryEvent =
  createDomainEventFactory(matchSummaryEventNames);
