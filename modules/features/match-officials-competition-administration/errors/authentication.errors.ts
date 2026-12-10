import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return compError({
    code: COMP_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return compError({
    code: COMP_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return compError({
    code: COMP_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
