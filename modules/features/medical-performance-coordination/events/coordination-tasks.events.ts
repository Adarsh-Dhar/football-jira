import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const coordinationTasksEventNames = MEDP_EVENT_NAMES.coordinationTasks;
export const createCoordinationTaskEvent =
  createDomainEventFactory(coordinationTasksEventNames);
