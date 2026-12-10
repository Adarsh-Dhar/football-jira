import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const travelSafetyPlansEventNames = LOGI_EVENT_NAMES.travelSafetyPlans;
export const createTravelSafetyPlansEvent =
  createDomainEventFactory(travelSafetyPlansEventNames);
