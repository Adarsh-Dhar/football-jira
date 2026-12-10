import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function occurrenceNotFound(occurrenceId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_NOT_FOUND,
    details: { occurrenceId },
  });
}

export function occurrenceInvalidTransition(
  details?: Record<string, unknown>,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_INVALID_TRANSITION,
    details,
  });
}

export function occurrenceUnknownEventType(eventTypeId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_UNKNOWN_EVENT_TYPE,
    details: { eventTypeId },
  });
}
