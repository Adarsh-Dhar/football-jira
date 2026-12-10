import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const fineFundLedgerEventNames = FIN_EVENT_NAMES.fineFundLedger;
export const createFineFundLedgerEvent =
  createDomainEventFactory(fineFundLedgerEventNames);
