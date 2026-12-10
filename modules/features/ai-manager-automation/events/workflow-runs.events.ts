import { AUTOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workflowRunsEventNames = AUTOM_EVENT_NAMES.workflowRuns;
export const createWorkflowRunsEvent =
  createDomainEventFactory(workflowRunsEventNames);
