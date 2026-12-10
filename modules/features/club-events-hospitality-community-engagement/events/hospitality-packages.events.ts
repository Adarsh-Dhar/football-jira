import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const hospitalityPackagesEventNames = CEVENT_EVENT_NAMES.hospitalityPackages;
export const createHospitalityPackagesEvent =
  createDomainEventFactory(hospitalityPackagesEventNames);
