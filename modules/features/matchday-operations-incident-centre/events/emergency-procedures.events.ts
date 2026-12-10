import { MDAY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const emergencyProceduresEventNames = MDAY_EVENT_NAMES.emergencyProcedures;
export const createEmergencyProceduresEvent =
  createDomainEventFactory(emergencyProceduresEventNames);
