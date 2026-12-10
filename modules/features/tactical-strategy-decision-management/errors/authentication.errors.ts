import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return tactError({
    code: TACT_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return tactError({
    code: TACT_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return tactError({
    code: TACT_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
