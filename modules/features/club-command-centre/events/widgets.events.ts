import { CMD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const widgetEventNames = CMD_EVENT_NAMES.widgets;
export const createWidgetEvent =
  createDomainEventFactory(widgetEventNames);
