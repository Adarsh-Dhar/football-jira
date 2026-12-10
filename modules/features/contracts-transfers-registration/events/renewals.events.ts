import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const renewalEventNames = CTR_EVENT_NAMES.renewals;
export const createRenewalEvent =
  createDomainEventFactory(renewalEventNames);
