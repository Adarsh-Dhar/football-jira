import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const giftsHospitalityEventNames = ETHICS_EVENT_NAMES.giftsHospitality;
export const createGiftsHospitalityEvent =
  createDomainEventFactory(giftsHospitalityEventNames);
