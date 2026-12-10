import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return cultureError({
    code: CULTURE_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return cultureError({
    code: CULTURE_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return cultureError({
    code: CULTURE_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
