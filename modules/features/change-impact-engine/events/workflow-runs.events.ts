import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workflowRunsEventNames = IMPACT_EVENT_NAMES.workflowRuns;
export const createWorkflowRunEvent =
  createDomainEventFactory(workflowRunsEventNames);
