import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const recognitionsEventNames = REL_EVENT_NAMES.recognitions;
export const createRecognitionsEvent =
  createDomainEventFactory(recognitionsEventNames);
