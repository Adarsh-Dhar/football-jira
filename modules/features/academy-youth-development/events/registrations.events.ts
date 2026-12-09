import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const registrationEventNames = ACADEMY_EVENT_NAMES.registrations;
export const createRegistrationEvent =
  createDomainEventFactory(registrationEventNames);
