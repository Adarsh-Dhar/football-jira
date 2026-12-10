import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const appealDeadlinesEventNames = COMP_EVENT_NAMES.appealDeadlines;
export const createAppealDeadlinesEvent =
  createDomainEventFactory(appealDeadlinesEventNames);
