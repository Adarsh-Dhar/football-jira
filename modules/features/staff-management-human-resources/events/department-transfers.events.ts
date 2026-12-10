import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const departmentTransfersEventNames = HR_EVENT_NAMES.departmentTransfers;
export const createDepartmentTransfersEvent =
  createDomainEventFactory(departmentTransfersEventNames);
