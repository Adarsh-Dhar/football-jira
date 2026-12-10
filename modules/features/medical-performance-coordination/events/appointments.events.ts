import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const appointmentsEventNames = MEDP_EVENT_NAMES.appointments;
export const createAppointmentEvent =
  createDomainEventFactory(appointmentsEventNames);
