import { RECRUIT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const targetsEventNames = RECRUIT_EVENT_NAMES.targets;
export const createTargetsEvent =
  createDomainEventFactory(targetsEventNames);
