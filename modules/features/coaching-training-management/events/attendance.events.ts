import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const attendanceEventNames = COACH_EVENT_NAMES.attendance;
export const createAttendanceEvent =
  createDomainEventFactory(attendanceEventNames);
