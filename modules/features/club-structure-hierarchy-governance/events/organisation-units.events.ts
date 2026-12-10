import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const organisationUnitsEventNames = GOV_EVENT_NAMES.organisationUnits;
export const createOrganisationUnitsEvent =
  createDomainEventFactory(organisationUnitsEventNames);
