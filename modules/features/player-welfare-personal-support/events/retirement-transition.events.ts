import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const retirementTransitionEventNames = WELF_EVENT_NAMES.retirementTransition;
export const createRetirementTransitionEvent =
  createDomainEventFactory(retirementTransitionEventNames);
