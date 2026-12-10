import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const languageSupportEventNames = WELF_EVENT_NAMES.languageSupport;
export const createLanguageSupportEvent =
  createDomainEventFactory(languageSupportEventNames);
