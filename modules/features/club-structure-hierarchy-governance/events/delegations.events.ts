import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const delegationsEventNames = GOV_EVENT_NAMES.delegations;
export const createDelegationsEvent =
  createDomainEventFactory(delegationsEventNames);
