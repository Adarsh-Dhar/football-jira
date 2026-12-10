import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const imageRightsConsentsEventNames = PPR_EVENT_NAMES.imageRightsConsents;
export const createImageRightsConsentsEvent =
  createDomainEventFactory(imageRightsConsentsEventNames);
