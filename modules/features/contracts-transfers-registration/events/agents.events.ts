import { CTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const agentEventNames = CTR_EVENT_NAMES.agents;
export const createAgentEvent =
  createDomainEventFactory(agentEventNames);
