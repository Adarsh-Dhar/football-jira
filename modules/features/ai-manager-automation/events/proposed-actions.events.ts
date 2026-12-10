import { AUTOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const proposedActionsEventNames = AUTOM_EVENT_NAMES.proposedActions;
export const createProposedActionsEvent =
  createDomainEventFactory(proposedActionsEventNames);
