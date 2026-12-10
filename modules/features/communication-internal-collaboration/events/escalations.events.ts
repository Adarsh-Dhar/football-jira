import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const escalationsEventNames = COMMS_EVENT_NAMES.escalations;
export const createEscalationsEvent =
  createDomainEventFactory(escalationsEventNames);
