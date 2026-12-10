import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return relError({
    code: REL_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return relError({
    code: REL_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return relError({
    code: REL_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
