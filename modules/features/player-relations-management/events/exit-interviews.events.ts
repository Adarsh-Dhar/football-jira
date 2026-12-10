import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const exitInterviewsEventNames = REL_EVENT_NAMES.exitInterviews;
export const createExitInterviewsEvent =
  createDomainEventFactory(exitInterviewsEventNames);
