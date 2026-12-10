import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const supplementApprovalsEventNames = NUTR_EVENT_NAMES.supplementApprovals;
export const createSupplementApprovalsEvent =
  createDomainEventFactory(supplementApprovalsEventNames);
