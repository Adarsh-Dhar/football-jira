import { KIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const issuesEventNames = KIT_EVENT_NAMES.issues;
export const createIssuesEvent =
  createDomainEventFactory(issuesEventNames);
