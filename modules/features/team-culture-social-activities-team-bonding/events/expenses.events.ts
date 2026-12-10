import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const expensesEventNames = CULTURE_EVENT_NAMES.expenses;
export const createExpensesEvent =
  createDomainEventFactory(expensesEventNames);
