import { AIOPS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const suggestionsEventNames = AIOPS_EVENT_NAMES.suggestions;
export const createSuggestionsEvent =
  createDomainEventFactory(suggestionsEventNames);
