import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingCoursesEventNames = ETHICS_EVENT_NAMES.trainingCourses;
export const createTrainingCoursesEvent =
  createDomainEventFactory(trainingCoursesEventNames);
