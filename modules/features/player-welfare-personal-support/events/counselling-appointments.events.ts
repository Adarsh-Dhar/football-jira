import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const counsellingAppointmentsEventNames = WELF_EVENT_NAMES.counsellingAppointments;
export const createCounsellingAppointmentsEvent =
  createDomainEventFactory(counsellingAppointmentsEventNames);
