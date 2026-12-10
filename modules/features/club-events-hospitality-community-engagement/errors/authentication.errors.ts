import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return ceventError({
    code: CEVENT_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return ceventError({
    code: CEVENT_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return ceventError({
    code: CEVENT_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
