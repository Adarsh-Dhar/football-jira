import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const lineupEventNames = TACT_EVENT_NAMES.lineups;
export const createLineupEvent =
  createDomainEventFactory(lineupEventNames);
