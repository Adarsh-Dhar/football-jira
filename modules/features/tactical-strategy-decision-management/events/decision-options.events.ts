import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const decisionOptionEventNames = TACT_EVENT_NAMES.decisionOptions;
export const createDecisionOptionEvent =
  createDomainEventFactory(decisionOptionEventNames);
