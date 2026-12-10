import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workloadAlertEventNames = PERF_EVENT_NAMES.workloadAlerts;
export const createWorkloadAlertEvent =
  createDomainEventFactory(workloadAlertEventNames);
