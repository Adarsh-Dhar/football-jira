import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function databaseError(
  message = "Database operation failed",
  cause?: unknown,
) {
  return hrError({
    code: HR_ERROR_CODES.DATABASE_ERROR,
    message,
    cause,
  });
}

export function constraintViolation(
  constraint: string,
  details?: unknown,
) {
  return hrError({
    code: HR_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION,
    message: `Constraint violation: ${constraint}`,
    details: { constraint, ...(details as object) },
  });
}

export function transactionFailed(cause?: unknown) {
  return hrError({
    code: HR_ERROR_CODES.TRANSACTION_FAILED,
    cause,
  });
}
