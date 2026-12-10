import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const competitionRulesEventNames = COMP_EVENT_NAMES.competitionRules;
export const createCompetitionRulesEvent =
  createDomainEventFactory(competitionRulesEventNames);
