import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return ctrError({
    code: CTR_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return ctrError({
    code: CTR_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return ctrError({
    code: CTR_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
