import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function dependencyNotFound(dependencyId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_NOT_FOUND,
    details: { dependencyId },
  });
}

export function dependencyInvalidTransition(
  details?: Record<string, unknown>,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_INVALID_TRANSITION,
    details,
  });
}

export function dependencySelfReference(
  details?: Record<string, unknown>,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_SELF_REFERENCE,
    details,
  });
}
