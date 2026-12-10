import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const brandProfilesEventNames = PPR_EVENT_NAMES.brandProfiles;
export const createBrandProfilesEvent =
  createDomainEventFactory(brandProfilesEventNames);
