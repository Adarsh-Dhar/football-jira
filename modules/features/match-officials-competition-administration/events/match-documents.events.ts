import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchDocumentsEventNames = COMP_EVENT_NAMES.matchDocuments;
export const createMatchDocumentsEvent =
  createDomainEventFactory(matchDocumentsEventNames);
