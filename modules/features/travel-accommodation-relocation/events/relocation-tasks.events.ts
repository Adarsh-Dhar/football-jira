import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const relocationTasksEventNames = ACCOM_EVENT_NAMES.relocationTasks;
export const createRelocationTasksEvent =
  createDomainEventFactory(relocationTasksEventNames);
