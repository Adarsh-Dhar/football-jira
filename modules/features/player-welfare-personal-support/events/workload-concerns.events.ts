import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workloadConcernsEventNames = WELF_EVENT_NAMES.workloadConcerns;
export const createWorkloadConcernsEvent =
  createDomainEventFactory(workloadConcernsEventNames);
