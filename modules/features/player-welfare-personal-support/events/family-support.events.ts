import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const familySupportEventNames = WELF_EVENT_NAMES.familySupport;
export const createFamilySupportEvent =
  createDomainEventFactory(familySupportEventNames);
