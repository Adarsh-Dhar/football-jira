import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const categoriesEventNames = DISC_EVENT_NAMES.categories;
export const createCategoriesEvent =
  createDomainEventFactory(categoriesEventNames);
