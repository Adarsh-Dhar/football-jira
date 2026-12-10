import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const loanEventNames = CTR_EVENT_NAMES.loans;
export const createLoanEvent =
  createDomainEventFactory(loanEventNames);
