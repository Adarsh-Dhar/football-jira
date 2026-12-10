import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const objectivesEventNames = SEASON_EVENT_NAMES.objectives;
export const createObjectivesEvent =
  createDomainEventFactory(objectivesEventNames);
