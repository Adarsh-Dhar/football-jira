import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const policiesEventNames = ETHICS_EVENT_NAMES.policies;
export const createPoliciesEvent =
  createDomainEventFactory(policiesEventNames);
