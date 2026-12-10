import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return facError({
    code: FAC_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return facError({
    code: FAC_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return facError({
    code: FAC_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
