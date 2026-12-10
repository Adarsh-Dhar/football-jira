import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const messageThreadsEventNames = COMMS_EVENT_NAMES.messageThreads;
export const createMessageThreadsEvent =
  createDomainEventFactory(messageThreadsEventNames);
