import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return logiError({
    code: LOGI_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return logiError({
    code: LOGI_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return logiError({
    code: LOGI_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
