import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sharedDocumentsEventNames = COMMS_EVENT_NAMES.sharedDocuments;
export const createSharedDocumentsEvent =
  createDomainEventFactory(sharedDocumentsEventNames);
