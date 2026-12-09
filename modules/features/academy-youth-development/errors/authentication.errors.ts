import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return academyError({
    code: ACADEMY_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return academyError({
    code: ACADEMY_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return academyError({
    code: ACADEMY_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
