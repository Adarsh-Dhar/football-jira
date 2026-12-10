import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return commsError({
    code: COMMS_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return commsError({
    code: COMMS_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return commsError({
    code: COMMS_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
