import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const disciplinaryCasesEventNames = HR_EVENT_NAMES.disciplinaryCases;
export const createDisciplinaryCasesEvent =
  createDomainEventFactory(disciplinaryCasesEventNames);
