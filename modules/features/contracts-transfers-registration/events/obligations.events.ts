import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const obligationEventNames = CTR_EVENT_NAMES.obligations;
export const createObligationEvent =
  createDomainEventFactory(obligationEventNames);
