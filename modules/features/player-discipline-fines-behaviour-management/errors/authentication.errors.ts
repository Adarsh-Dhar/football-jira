import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return discError({
    code: DISC_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return discError({
    code: DISC_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return discError({
    code: DISC_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
