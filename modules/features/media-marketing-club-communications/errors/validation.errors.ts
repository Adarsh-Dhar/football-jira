import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function invalidInput(
  message: string,
  details?: unknown,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.VALIDATION_ERROR,
    message,
    details,
  });
}

export function missingField(field: string) {
  return invalidInput(`Missing required field: ${field}`);
}
