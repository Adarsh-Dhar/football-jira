import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const travellerManifestEventNames = LOGI_EVENT_NAMES.travellerManifest;
export const createTravellerManifestEvent =
  createDomainEventFactory(travellerManifestEventNames);
