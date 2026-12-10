import { mdayError } from "./error-factory.ts";
import { MDAY_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return mdayError({
    code: MDAY_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return mdayError({
    code: MDAY_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return mdayError({
    code: MDAY_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
