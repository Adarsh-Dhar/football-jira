import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const dueDiligenceEventNames = RECRUIT_EVENT_NAMES.dueDiligence;
export const createDueDiligenceEvent =
  createDomainEventFactory(dueDiligenceEventNames);
