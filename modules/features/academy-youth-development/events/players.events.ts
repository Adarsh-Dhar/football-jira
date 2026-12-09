import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const playerEventNames = ACADEMY_EVENT_NAMES.players;
export const createPlayerEvent =
  createDomainEventFactory(playerEventNames);
