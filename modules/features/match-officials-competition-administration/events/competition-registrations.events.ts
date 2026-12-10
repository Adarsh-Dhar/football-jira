import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const competitionRegistrationsEventNames = COMP_EVENT_NAMES.competitionRegistrations;
export const createCompetitionRegistrationsEvent =
  createDomainEventFactory(competitionRegistrationsEventNames);
