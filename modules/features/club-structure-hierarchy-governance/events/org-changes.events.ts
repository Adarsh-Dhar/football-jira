import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const orgChangesEventNames = GOV_EVENT_NAMES.orgChanges;
export const createOrgChangesEvent =
  createDomainEventFactory(orgChangesEventNames);
