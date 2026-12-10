import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const decisionEventNames = TACT_EVENT_NAMES.decisions;
export const createDecisionEvent =
  createDomainEventFactory(decisionEventNames);
