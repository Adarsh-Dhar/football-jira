import { CMD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const briefingEventNames = CMD_EVENT_NAMES.briefings;
export const createBriefingEvent =
  createDomainEventFactory(briefingEventNames);
