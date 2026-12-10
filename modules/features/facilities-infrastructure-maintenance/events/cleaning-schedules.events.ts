import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const cleaningSchedulesEventNames = FAC_EVENT_NAMES.cleaningSchedules;
export const createCleaningSchedulesEvent =
  createDomainEventFactory(cleaningSchedulesEventNames);
