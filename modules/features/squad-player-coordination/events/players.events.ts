import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const PlayerEventNames = SQUAD_EVENT_NAMES.players;
export const createPlayerEvent =
  createDomainEventFactory(PlayerEventNames);
