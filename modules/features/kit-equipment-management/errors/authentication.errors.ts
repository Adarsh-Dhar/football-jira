import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return kitError({
    code: KIT_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return kitError({
    code: KIT_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return kitError({
    code: KIT_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
