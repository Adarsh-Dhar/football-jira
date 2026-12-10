import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const announcementsEventNames = COMMS_EVENT_NAMES.announcements;
export const createAnnouncementsEvent =
  createDomainEventFactory(announcementsEventNames);
