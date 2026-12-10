import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const surveysEventNames = REL_EVENT_NAMES.surveys;
export const createSurveysEvent =
  createDomainEventFactory(surveysEventNames);
