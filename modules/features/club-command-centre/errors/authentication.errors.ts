import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
