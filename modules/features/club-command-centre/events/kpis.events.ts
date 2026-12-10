import { CMD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const kpiEventNames = CMD_EVENT_NAMES.kpis;
export const createKpiEvent =
  createDomainEventFactory(kpiEventNames);
