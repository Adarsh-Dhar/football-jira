import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mentoringEventNames = REL_EVENT_NAMES.mentoring;
export const createMentoringEvent =
  createDomainEventFactory(mentoringEventNames);
