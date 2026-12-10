import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mediaAppearancesEventNames = PPR_EVENT_NAMES.mediaAppearances;
export const createMediaAppearancesEvent =
  createDomainEventFactory(mediaAppearancesEventNames);
