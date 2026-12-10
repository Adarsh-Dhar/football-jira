import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const recoveryActivityEventNames =
  PERF_EVENT_NAMES.recoveryActivities;
export const createRecoveryActivityEvent =
  createDomainEventFactory(recoveryActivityEventNames);
