import { SEC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const securityPlansEventNames = SEC_EVENT_NAMES.securityPlans;
export const createSecurityPlansEvent =
  createDomainEventFactory(securityPlansEventNames);
