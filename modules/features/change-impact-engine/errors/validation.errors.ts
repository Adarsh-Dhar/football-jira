import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function invalidInput(
  message = "Invalid input",
  details?: unknown,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.VALIDATION_ERROR,
    message,
    details,
  });
}

export function missingField(field: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.VALIDATION_ERROR,
    message: `Missing required field: ${field}`,
    details: { field },
  });
}
