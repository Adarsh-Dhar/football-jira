import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function eventTypeNotFound(eventTypeId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_NOT_FOUND,
    details: { eventTypeId },
  });
}

export function eventTypeInUse(eventTypeId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_IN_USE,
    details: { eventTypeId },
  });
}

export function eventTypeInvalidStatus(
  details?: Record<string, unknown>,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_INVALID_STATUS,
    details,
  });
}
