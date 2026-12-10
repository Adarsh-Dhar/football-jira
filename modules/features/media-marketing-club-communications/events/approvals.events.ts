import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const approvalsEventNames = MKTG_EVENT_NAMES.approvals;
export const createApprovalsEvent =
  createDomainEventFactory(approvalsEventNames);
