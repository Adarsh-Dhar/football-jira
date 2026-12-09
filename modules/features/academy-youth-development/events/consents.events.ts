import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const consentEventNames = ACADEMY_EVENT_NAMES.consents;
export const createConsentEvent =
  createDomainEventFactory(consentEventNames);
