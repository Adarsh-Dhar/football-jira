import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const academyEventNames = ACADEMY_EVENT_NAMES.academyEvents;
export const createAcademyEvent =
  createDomainEventFactory(academyEventNames);
