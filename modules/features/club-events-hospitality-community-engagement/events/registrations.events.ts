import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const registrationsEventNames = CEVENT_EVENT_NAMES.registrations;
export const createRegistrationsEvent =
  createDomainEventFactory(registrationsEventNames);
