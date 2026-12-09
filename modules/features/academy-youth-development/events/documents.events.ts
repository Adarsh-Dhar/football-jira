import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const documentEventNames = ACADEMY_EVENT_NAMES.documents;
export const createDocumentEvent =
  createDomainEventFactory(documentEventNames);
