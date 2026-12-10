import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const OnboardingTaskEventNames = SQUAD_EVENT_NAMES.onboardingTasks;
export const createOnboardingTaskEvent =
  createDomainEventFactory(OnboardingTaskEventNames);
