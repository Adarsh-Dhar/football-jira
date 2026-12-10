import { DEPARTMENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const departmentEventNames =
  DEPARTMENT_EVENT_NAMES.departments;
export const createDepartmentEvent =
  createDomainEventFactory(departmentEventNames);
