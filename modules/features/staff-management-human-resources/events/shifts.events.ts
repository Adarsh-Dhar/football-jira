import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const shiftsEventNames = HR_EVENT_NAMES.shifts;
export const createShiftsEvent =
  createDomainEventFactory(shiftsEventNames);
