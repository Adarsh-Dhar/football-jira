import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const EmergencyContactEventNames = SQUAD_EVENT_NAMES.emergencyContacts;
export const createEmergencyContactEvent =
  createDomainEventFactory(EmergencyContactEventNames);
