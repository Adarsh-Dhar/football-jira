import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const playerRoleEventNames = TACT_EVENT_NAMES.playerRoles;
export const createPlayerRoleEvent =
  createDomainEventFactory(playerRoleEventNames);
