import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const milestoneEventNames = INJURY_EVENT_NAMES.milestones;
export const createMilestoneEvent =
  createDomainEventFactory(milestoneEventNames);
