import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const socialBudgetsEventNames = CULTURE_EVENT_NAMES.socialBudgets;
export const createSocialBudgetsEvent =
  createDomainEventFactory(socialBudgetsEventNames);
