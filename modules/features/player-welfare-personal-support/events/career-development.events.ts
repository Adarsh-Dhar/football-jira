import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const careerDevelopmentEventNames = WELF_EVENT_NAMES.careerDevelopment;
export const createCareerDevelopmentEvent =
  createDomainEventFactory(careerDevelopmentEventNames);
