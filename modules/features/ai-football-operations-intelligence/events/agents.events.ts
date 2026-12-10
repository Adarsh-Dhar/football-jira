import { AIOPS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const agentsEventNames = AIOPS_EVENT_NAMES.agents;
export const createAgentsEvent =
  createDomainEventFactory(agentsEventNames);
