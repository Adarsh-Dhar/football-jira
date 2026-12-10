import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const decisionRightsEventNames = GOV_EVENT_NAMES.decisionRights;
export const createDecisionRightsEvent =
  createDomainEventFactory(decisionRightsEventNames);
