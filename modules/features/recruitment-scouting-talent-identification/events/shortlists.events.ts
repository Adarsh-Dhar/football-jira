import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const shortlistsEventNames = RECRUIT_EVENT_NAMES.shortlists;
export const createShortlistsEvent =
  createDomainEventFactory(shortlistsEventNames);
