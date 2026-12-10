import { MEDIA_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const statementsEventNames = MEDIA_EVENT_NAMES.statements;
export const createStatementsEvent =
  createDomainEventFactory(statementsEventNames);
