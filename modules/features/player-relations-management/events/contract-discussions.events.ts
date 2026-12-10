import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contractDiscussionsEventNames = REL_EVENT_NAMES.contractDiscussions;
export const createContractDiscussionsEvent =
  createDomainEventFactory(contractDiscussionsEventNames);
