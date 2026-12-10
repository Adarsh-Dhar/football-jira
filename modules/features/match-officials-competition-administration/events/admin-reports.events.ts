import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const adminReportsEventNames = COMP_EVENT_NAMES.adminReports;
export const createAdminReportsEvent =
  createDomainEventFactory(adminReportsEventNames);
