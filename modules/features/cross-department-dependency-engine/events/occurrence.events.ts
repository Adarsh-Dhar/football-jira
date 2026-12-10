import { DEPENDENCY_ENGINE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const occurrenceEventNames =
  DEPENDENCY_ENGINE_EVENT_NAMES.occurrences;
export const createOccurrenceEvent =
  createDomainEventFactory(occurrenceEventNames);
