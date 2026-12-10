import { SOP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const templatesEventNames = SOP_EVENT_NAMES.templates;
export const createTemplatesEvent =
  createDomainEventFactory(templatesEventNames);
