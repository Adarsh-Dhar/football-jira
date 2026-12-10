import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const screeningSchedulesEventNames = MEDP_EVENT_NAMES.screeningSchedules;
export const createScreeningScheduleEvent =
  createDomainEventFactory(screeningSchedulesEventNames);
