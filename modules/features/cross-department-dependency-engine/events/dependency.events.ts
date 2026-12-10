import { DEPENDENCY_ENGINE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const dependencyEventNames =
  DEPENDENCY_ENGINE_EVENT_NAMES.dependencies;
export const createDependencyEvent =
  createDomainEventFactory(dependencyEventNames);
