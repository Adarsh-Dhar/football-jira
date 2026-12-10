import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const birthdaysEventNames = CULTURE_EVENT_NAMES.birthdays;
export const createBirthdaysEvent =
  createDomainEventFactory(birthdaysEventNames);
