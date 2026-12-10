import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const disciplinaryNoticesEventNames = COMP_EVENT_NAMES.disciplinaryNotices;
export const createDisciplinaryNoticesEvent =
  createDomainEventFactory(disciplinaryNoticesEventNames);
