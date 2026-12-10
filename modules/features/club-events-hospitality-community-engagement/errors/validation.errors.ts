import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function invalidInput(
  message: string,
  details?: unknown,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.VALIDATION_ERROR,
    message,
    details,
  });
}

export function missingField(field: string) {
  return invalidInput(`Missing required field: ${field}`);
}
