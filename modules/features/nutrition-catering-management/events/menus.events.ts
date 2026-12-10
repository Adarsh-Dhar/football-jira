import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const menusEventNames = NUTR_EVENT_NAMES.menus;
export const createMenusEvent =
  createDomainEventFactory(menusEventNames);
