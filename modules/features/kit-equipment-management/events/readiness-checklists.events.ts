import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const readinessChecklistsEventNames = KIT_EVENT_NAMES.readinessChecklists;
export const createReadinessChecklistsEvent =
  createDomainEventFactory(readinessChecklistsEventNames);
