import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const correspondenceEventNames = COMP_EVENT_NAMES.correspondence;
export const createCorrespondenceEvent =
  createDomainEventFactory(correspondenceEventNames);
