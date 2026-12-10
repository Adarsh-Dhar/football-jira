import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const financialEducationEventNames = WELF_EVENT_NAMES.financialEducation;
export const createFinancialEducationEvent =
  createDomainEventFactory(financialEducationEventNames);
