import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const leaveRequestsEventNames = HR_EVENT_NAMES.leaveRequests;
export const createLeaveRequestsEvent =
  createDomainEventFactory(leaveRequestsEventNames);
