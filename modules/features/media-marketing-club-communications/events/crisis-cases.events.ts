import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const crisisCasesEventNames = MKTG_EVENT_NAMES.crisisCases;
export const createCrisisCasesEvent =
  createDomainEventFactory(crisisCasesEventNames);
