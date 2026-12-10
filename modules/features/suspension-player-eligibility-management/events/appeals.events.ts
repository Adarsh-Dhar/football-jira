import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const appealNames = ELIG_EVENT_NAMES.appeals;
export const createAppealEvent =
  createDomainEventFactory(appealNames);
