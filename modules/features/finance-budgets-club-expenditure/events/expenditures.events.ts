import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const expendituresEventNames = FIN_EVENT_NAMES.expenditures;
export const createExpendituresEvent =
  createDomainEventFactory(expendituresEventNames);
