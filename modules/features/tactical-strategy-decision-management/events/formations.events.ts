import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const formationEventNames = TACT_EVENT_NAMES.formations;
export const createFormationEvent =
  createDomainEventFactory(formationEventNames);
