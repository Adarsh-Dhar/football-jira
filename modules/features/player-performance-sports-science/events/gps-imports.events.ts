import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const gpsImportEventNames = PERF_EVENT_NAMES.gpsImports;
export const createGpsImportEvent =
  createDomainEventFactory(gpsImportEventNames);
