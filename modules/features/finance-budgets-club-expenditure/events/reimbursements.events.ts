import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reimbursementsEventNames = FIN_EVENT_NAMES.reimbursements;
export const createReimbursementsEvent =
  createDomainEventFactory(reimbursementsEventNames);
