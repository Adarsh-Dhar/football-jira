import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const deadlinesEventNames = COMP_EVENT_NAMES.deadlines;
export const createDeadlinesEvent =
  createDomainEventFactory(deadlinesEventNames);
