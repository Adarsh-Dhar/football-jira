import { AIOPS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const queriesEventNames = AIOPS_EVENT_NAMES.queries;
export const createQueriesEvent =
  createDomainEventFactory(queriesEventNames);
