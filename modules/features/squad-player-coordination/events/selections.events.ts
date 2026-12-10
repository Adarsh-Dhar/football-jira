import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const SelectionEventNames = SQUAD_EVENT_NAMES.selections;
export const createSelectionEvent =
  createDomainEventFactory(SelectionEventNames);
