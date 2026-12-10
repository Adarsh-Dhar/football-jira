import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const staffRostersEventNames = MEDP_EVENT_NAMES.staffRosters;
export const createStaffRosterEvent =
  createDomainEventFactory(staffRostersEventNames);
