import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const assetLibraryEventNames = PPR_EVENT_NAMES.assetLibrary;
export const createAssetLibraryEvent =
  createDomainEventFactory(assetLibraryEventNames);
