import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const squadAlertNames = ELIG_EVENT_NAMES.squadAlerts;
export const createSquadAlertEvent =
  createDomainEventFactory(squadAlertNames);
