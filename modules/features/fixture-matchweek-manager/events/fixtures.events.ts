import { FIIXT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const fixtureEventNames = FIIXT_EVENT_NAMES.fixtures;
export const createFixtureEvent =
  createDomainEventFactory(fixtureEventNames);
