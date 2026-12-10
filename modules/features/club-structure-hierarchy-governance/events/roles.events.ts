import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const rolesEventNames = GOV_EVENT_NAMES.roles;
export const createRolesEvent =
  createDomainEventFactory(rolesEventNames);
