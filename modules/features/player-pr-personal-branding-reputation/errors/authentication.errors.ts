import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return pprError({
    code: PPR_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return pprError({
    code: PPR_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return pprError({
    code: PPR_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
