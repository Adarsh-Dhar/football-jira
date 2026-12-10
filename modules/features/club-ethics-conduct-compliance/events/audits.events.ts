import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const auditsEventNames = ETHICS_EVENT_NAMES.audits;
export const createAuditsEvent =
  createDomainEventFactory(auditsEventNames);
