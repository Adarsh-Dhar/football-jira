import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const matchdayCateringEventNames = NUTR_EVENT_NAMES.matchdayCatering;
export const createMatchdayCateringEvent =
  createDomainEventFactory(matchdayCateringEventNames);
