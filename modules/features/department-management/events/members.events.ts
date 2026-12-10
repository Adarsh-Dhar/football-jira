import { DEPARTMENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const memberEventNames = DEPARTMENT_EVENT_NAMES.members;
export const createMemberEvent =
  createDomainEventFactory(memberEventNames);
