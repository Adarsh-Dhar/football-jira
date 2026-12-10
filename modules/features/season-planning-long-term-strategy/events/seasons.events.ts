import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const seasonsEventNames = SEASON_EVENT_NAMES.seasons;
export const createSeasonsEvent =
  createDomainEventFactory(seasonsEventNames);
