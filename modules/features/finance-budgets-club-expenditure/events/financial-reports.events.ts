import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const financialReportsEventNames = FIN_EVENT_NAMES.financialReports;
export const createFinancialReportsEvent =
  createDomainEventFactory(financialReportsEventNames);
