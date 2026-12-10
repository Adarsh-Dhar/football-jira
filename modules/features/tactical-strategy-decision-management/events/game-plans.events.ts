import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const gamePlanEventNames = TACT_EVENT_NAMES.gamePlans;
export const createGamePlanEvent =
  createDomainEventFactory(gamePlanEventNames);
