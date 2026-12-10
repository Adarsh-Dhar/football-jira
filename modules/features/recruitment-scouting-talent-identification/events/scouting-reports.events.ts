import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const scoutingReportsEventNames = RECRUIT_EVENT_NAMES.scoutingReports;
export const createScoutingReportsEvent =
  createDomainEventFactory(scoutingReportsEventNames);
