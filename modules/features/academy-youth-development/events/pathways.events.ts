import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const pathwayEventNames = ACADEMY_EVENT_NAMES.pathways;
export const createPathwayEvent =
  createDomainEventFactory(pathwayEventNames);
