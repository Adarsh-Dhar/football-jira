import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function databaseError(
  message = "Database operation failed",
  cause?: unknown,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DATABASE_ERROR,
    message,
    cause,
  });
}

export function constraintViolation(
  constraint: string,
  details?: unknown,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION,
    message: `Constraint violation: ${constraint}`,
    details: { constraint, ...(details as object) },
  });
}

export function transactionFailed(cause?: unknown) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.TRANSACTION_FAILED,
    cause,
  });
}
