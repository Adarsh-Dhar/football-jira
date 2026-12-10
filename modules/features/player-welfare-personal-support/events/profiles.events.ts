import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const profilesEventNames = WELF_EVENT_NAMES.profiles;
export const createProfilesEvent =
  createDomainEventFactory(profilesEventNames);
