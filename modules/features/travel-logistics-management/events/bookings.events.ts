import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const bookingsEventNames = LOGI_EVENT_NAMES.bookings;
export const createBookingsEvent =
  createDomainEventFactory(bookingsEventNames);
