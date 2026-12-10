import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reservationsEventNames = ACCOM_EVENT_NAMES.reservations;
export const createReservationsEvent =
  createDomainEventFactory(reservationsEventNames);
