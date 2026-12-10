import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sponsorObligationsEventNames = PPR_EVENT_NAMES.sponsorObligations;
export const createSponsorObligationsEvent =
  createDomainEventFactory(sponsorObligationsEventNames);
