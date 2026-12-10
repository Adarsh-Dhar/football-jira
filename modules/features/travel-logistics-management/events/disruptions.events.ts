import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const disruptionsEventNames = LOGI_EVENT_NAMES.disruptions;
export const createDisruptionsEvent =
  createDomainEventFactory(disruptionsEventNames);
