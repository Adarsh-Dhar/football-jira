import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const competitionEventNames = FIIXT_EVENT_NAMES.competitions;
export const createCompetitionEvent =
  createDomainEventFactory(competitionEventNames);
