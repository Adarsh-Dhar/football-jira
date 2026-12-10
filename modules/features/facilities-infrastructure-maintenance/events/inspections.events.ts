import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const inspectionsEventNames = FAC_EVENT_NAMES.inspections;
export const createInspectionsEvent =
  createDomainEventFactory(inspectionsEventNames);
