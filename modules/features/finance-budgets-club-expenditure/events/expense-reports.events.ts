import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const expenseReportsEventNames = FIN_EVENT_NAMES.expenseReports;
export const createExpenseReportsEvent =
  createDomainEventFactory(expenseReportsEventNames);
