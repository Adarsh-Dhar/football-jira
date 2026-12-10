import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const suspensionMatchNames = ELIG_EVENT_NAMES.suspensionMatches;
export const createSuspensionMatchEvent =
  createDomainEventFactory(suspensionMatchNames);
