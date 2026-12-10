import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const medicalRequestsEventNames = RECRUIT_EVENT_NAMES.medicalRequests;
export const createMedicalRequestsEvent =
  createDomainEventFactory(medicalRequestsEventNames);
