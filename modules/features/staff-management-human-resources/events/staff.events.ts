import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const staffEventNames = HR_EVENT_NAMES.staff;
export const createStaffEvent =
  createDomainEventFactory(staffEventNames);
