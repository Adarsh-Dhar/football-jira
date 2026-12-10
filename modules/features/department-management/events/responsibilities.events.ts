import { DEPARTMENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const responsibilityEventNames =
  DEPARTMENT_EVENT_NAMES.responsibilities;
export const createResponsibilityEvent =
  createDomainEventFactory(responsibilityEventNames);
