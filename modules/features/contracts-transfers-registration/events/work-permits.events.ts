import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workPermitEventNames = CTR_EVENT_NAMES.workPermits;
export const createWorkPermitEvent =
  createDomainEventFactory(workPermitEventNames);
