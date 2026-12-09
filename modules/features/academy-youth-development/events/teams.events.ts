import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const teamEventNames = ACADEMY_EVENT_NAMES.teams;
export const createTeamEvent =
  createDomainEventFactory(teamEventNames);
