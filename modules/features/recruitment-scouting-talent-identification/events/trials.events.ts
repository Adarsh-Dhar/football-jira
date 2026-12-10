import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trialsEventNames = RECRUIT_EVENT_NAMES.trials;
export const createTrialsEvent =
  createDomainEventFactory(trialsEventNames);
