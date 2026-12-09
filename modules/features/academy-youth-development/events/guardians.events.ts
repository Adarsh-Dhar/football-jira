import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const guardianEventNames = ACADEMY_EVENT_NAMES.guardians;
export const createGuardianEvent =
  createDomainEventFactory(guardianEventNames);
