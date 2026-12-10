import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const MembershipEventNames = SQUAD_EVENT_NAMES.memberships;
export const createMembershipEvent =
  createDomainEventFactory(MembershipEventNames);
