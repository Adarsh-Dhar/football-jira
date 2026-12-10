import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const interviewsEventNames = MKTG_EVENT_NAMES.interviews;
export const createInterviewsEvent =
  createDomainEventFactory(interviewsEventNames);
