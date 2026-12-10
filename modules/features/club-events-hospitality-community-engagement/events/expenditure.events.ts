import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const expenditureEventNames = CEVENT_EVENT_NAMES.expenditure;
export const createExpenditureEvent =
  createDomainEventFactory(expenditureEventNames);
