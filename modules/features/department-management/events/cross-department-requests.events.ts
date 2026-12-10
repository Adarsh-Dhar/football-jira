import { DEPARTMENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const crossDepartmentRequestEventNames =
  DEPARTMENT_EVENT_NAMES.crossDepartmentRequests;
export const createCrossDepartmentRequestEvent =
  createDomainEventFactory(crossDepartmentRequestEventNames);
