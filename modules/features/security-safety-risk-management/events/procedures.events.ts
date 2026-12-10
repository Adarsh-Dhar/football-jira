import { SEC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const proceduresEventNames = SEC_EVENT_NAMES.procedures;
export const createProceduresEvent =
  createDomainEventFactory(proceduresEventNames);
