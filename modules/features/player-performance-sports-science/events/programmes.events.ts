import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const programmeEventNames = PERF_EVENT_NAMES.programmes;
export const createProgrammeEvent =
  createDomainEventFactory(programmeEventNames);
