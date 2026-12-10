import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const checkInsEventNames = WELF_EVENT_NAMES.checkIns;
export const createCheckInsEvent =
  createDomainEventFactory(checkInsEventNames);
