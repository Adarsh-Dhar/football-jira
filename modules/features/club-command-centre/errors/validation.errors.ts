import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function invalidInput(
  message: string,
  details?: unknown,
) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.VALIDATION_ERROR,
    message,
    details,
  });
}

export function missingField(field: string) {
  return invalidInput(`Missing required field: ${field}`);
}
