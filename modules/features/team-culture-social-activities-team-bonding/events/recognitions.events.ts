import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const recognitionsEventNames = CULTURE_EVENT_NAMES.recognitions;
export const createRecognitionsEvent =
  createDomainEventFactory(recognitionsEventNames);
