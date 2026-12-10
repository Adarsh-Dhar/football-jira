import { SOP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const documentsEventNames = SOP_EVENT_NAMES.documents;
export const createDocumentsEvent =
  createDomainEventFactory(documentsEventNames);
