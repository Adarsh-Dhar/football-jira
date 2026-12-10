import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const cardEventNames = ELIG_EVENT_NAMES.cardEvents;
export const createCardEvent =
  createDomainEventFactory(cardEventNames);
