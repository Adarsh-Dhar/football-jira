import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const brandPartnershipsEventNames = PPR_EVENT_NAMES.brandPartnerships;
export const createBrandPartnershipsEvent =
  createDomainEventFactory(brandPartnershipsEventNames);
