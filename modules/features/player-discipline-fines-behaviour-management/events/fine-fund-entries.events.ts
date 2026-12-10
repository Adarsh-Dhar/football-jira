import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const fineFundEntriesEventNames = DISC_EVENT_NAMES.fineFundEntries;
export const createFineFundEntriesEvent =
  createDomainEventFactory(fineFundEntriesEventNames);
