import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const dietaryRequirementsEventNames = NUTR_EVENT_NAMES.dietaryRequirements;
export const createDietaryRequirementsEvent =
  createDomainEventFactory(dietaryRequirementsEventNames);
