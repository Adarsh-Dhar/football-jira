import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const agentCommunicationsEventNames = REL_EVENT_NAMES.agentCommunications;
export const createAgentCommunicationsEvent =
  createDomainEventFactory(agentCommunicationsEventNames);
