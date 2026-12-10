import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const onboardingTasksEventNames = HR_EVENT_NAMES.onboardingTasks;
export const createOnboardingTasksEvent =
  createDomainEventFactory(onboardingTasksEventNames);
