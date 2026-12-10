import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const travelDocumentsEventNames = LOGI_EVENT_NAMES.travelDocuments;
export const createTravelDocumentsEvent =
  createDomainEventFactory(travelDocumentsEventNames);
