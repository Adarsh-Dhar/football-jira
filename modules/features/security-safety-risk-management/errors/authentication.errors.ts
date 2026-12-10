import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return secError({
    code: SEC_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return secError({
    code: SEC_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return secError({
    code: SEC_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
