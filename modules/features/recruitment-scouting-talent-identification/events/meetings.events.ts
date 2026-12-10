import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const meetingsEventNames = RECRUIT_EVENT_NAMES.meetings;
export const createMeetingsEvent =
  createDomainEventFactory(meetingsEventNames);
