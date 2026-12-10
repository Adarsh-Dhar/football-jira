import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const registrationEventNames = CTR_EVENT_NAMES.registrations;
export const createRegistrationEvent =
  createDomainEventFactory(registrationEventNames);
