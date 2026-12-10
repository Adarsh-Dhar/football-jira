import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const appearancesEventNames = CEVENT_EVENT_NAMES.appearances;
export const createAppearancesEvent =
  createDomainEventFactory(appearancesEventNames);
