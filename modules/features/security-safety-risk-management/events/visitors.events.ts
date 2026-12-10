import { SEC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const visitorsEventNames = SEC_EVENT_NAMES.visitors;
export const createVisitorsEvent =
  createDomainEventFactory(visitorsEventNames);
