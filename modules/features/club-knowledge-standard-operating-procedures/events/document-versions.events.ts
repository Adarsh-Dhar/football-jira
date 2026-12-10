import { SOP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const documentVersionsEventNames = SOP_EVENT_NAMES.documentVersions;
export const createDocumentVersionsEvent =
  createDomainEventFactory(documentVersionsEventNames);
