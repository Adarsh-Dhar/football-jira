import { MEDIA_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const pressConferencesEventNames = MEDIA_EVENT_NAMES.pressConferences;
export const createPressConferencesEvent =
  createDomainEventFactory(pressConferencesEventNames);
