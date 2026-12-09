import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contractEventNames = ACADEMY_EVENT_NAMES.contracts;
export const createContractEvent =
  createDomainEventFactory(contractEventNames);
