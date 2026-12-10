import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const suspensionNames = ELIG_EVENT_NAMES.suspensions;
export const createSuspensionEvent =
  createDomainEventFactory(suspensionNames);
