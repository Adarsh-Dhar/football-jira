import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const budgetPlansEventNames = SEASON_EVENT_NAMES.budgetPlans;
export const createBudgetPlansEvent =
  createDomainEventFactory(budgetPlansEventNames);
