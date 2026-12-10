import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contractsEventNames = HR_EVENT_NAMES.contracts;
export const createContractsEvent =
  createDomainEventFactory(contractsEventNames);
