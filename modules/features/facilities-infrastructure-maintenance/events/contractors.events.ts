import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contractorsEventNames = FAC_EVENT_NAMES.contractors;
export const createContractorsEvent =
  createDomainEventFactory(contractorsEventNames);
