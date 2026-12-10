import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const invoicesEventNames = FIN_EVENT_NAMES.invoices;
export const createInvoicesEvent =
  createDomainEventFactory(invoicesEventNames);
