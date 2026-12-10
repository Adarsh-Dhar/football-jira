import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const budgetsEventNames = FIN_EVENT_NAMES.budgets;
export const createBudgetsEvent =
  createDomainEventFactory(budgetsEventNames);
