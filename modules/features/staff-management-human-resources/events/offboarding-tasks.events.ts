import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const offboardingTasksEventNames = HR_EVENT_NAMES.offboardingTasks;
export const createOffboardingTasksEvent =
  createDomainEventFactory(offboardingTasksEventNames);
