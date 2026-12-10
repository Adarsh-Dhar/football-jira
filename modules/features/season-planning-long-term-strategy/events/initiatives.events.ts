import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const initiativesEventNames = SEASON_EVENT_NAMES.initiatives;
export const createInitiativesEvent =
  createDomainEventFactory(initiativesEventNames);
