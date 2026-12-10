import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const SquadEventNames = SQUAD_EVENT_NAMES.squads;
export const createSquadEvent =
  createDomainEventFactory(SquadEventNames);
