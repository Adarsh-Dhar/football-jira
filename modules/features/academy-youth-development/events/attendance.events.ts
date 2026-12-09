import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const attendanceEventNames = ACADEMY_EVENT_NAMES.attendance;
export const createAttendanceEvent =
  createDomainEventFactory(attendanceEventNames);
