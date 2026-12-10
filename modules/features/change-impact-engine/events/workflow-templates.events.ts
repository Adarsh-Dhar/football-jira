import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const workflowTemplatesEventNames = IMPACT_EVENT_NAMES.workflowTemplates;
export const createWorkflowTemplateEvent =
  createDomainEventFactory(workflowTemplatesEventNames);
