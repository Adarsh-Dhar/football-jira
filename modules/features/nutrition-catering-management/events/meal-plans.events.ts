import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mealPlansEventNames = NUTR_EVENT_NAMES.mealPlans;
export const createMealPlansEvent =
  createDomainEventFactory(mealPlansEventNames);
