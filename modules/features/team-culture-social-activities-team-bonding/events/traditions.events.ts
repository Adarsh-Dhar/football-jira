import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const traditionsEventNames = CULTURE_EVENT_NAMES.traditions;
export const createTraditionsEvent =
  createDomainEventFactory(traditionsEventNames);
