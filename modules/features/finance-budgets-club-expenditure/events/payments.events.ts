import { FIN_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const paymentsEventNames = FIN_EVENT_NAMES.payments;
export const createPaymentsEvent =
  createDomainEventFactory(paymentsEventNames);
