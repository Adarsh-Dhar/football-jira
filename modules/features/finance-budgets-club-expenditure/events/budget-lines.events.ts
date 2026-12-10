import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const budgetLinesEventNames = FIN_EVENT_NAMES.budgetLines;
export const createBudgetLinesEvent =
  createDomainEventFactory(budgetLinesEventNames);
