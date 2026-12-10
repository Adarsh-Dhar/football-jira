import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const visaApplicationsEventNames = ACCOM_EVENT_NAMES.visaApplications;
export const createVisaApplicationsEvent =
  createDomainEventFactory(visaApplicationsEventNames);
