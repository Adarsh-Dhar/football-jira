import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trialEventNames = ACADEMY_EVENT_NAMES.trials;
export const createTrialEvent =
  createDomainEventFactory(trialEventNames);
