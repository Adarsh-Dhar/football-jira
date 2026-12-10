import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const leadershipGroupEventNames = REL_EVENT_NAMES.leadershipGroup;
export const createLeadershipGroupEvent =
  createDomainEventFactory(leadershipGroupEventNames);
