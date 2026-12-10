import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const maintenanceSchedulesEventNames = FAC_EVENT_NAMES.maintenanceSchedules;
export const createMaintenanceSchedulesEvent =
  createDomainEventFactory(maintenanceSchedulesEventNames);
