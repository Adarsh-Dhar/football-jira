import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const assetsEventNames = FAC_EVENT_NAMES.assets;
export const createAssetsEvent =
  createDomainEventFactory(assetsEventNames);
