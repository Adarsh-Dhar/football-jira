import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const auditActionsEventNames = ETHICS_EVENT_NAMES.auditActions;
export const createAuditActionsEvent =
  createDomainEventFactory(auditActionsEventNames);
