import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const oppositionAnalysisEventNames =
  TACT_EVENT_NAMES.oppositionAnalyses;
export const createOppositionAnalysisEvent =
  createDomainEventFactory(oppositionAnalysisEventNames);
