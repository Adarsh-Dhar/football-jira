import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return nutrError({
    code: NUTR_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return nutrError({
    code: NUTR_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return nutrError({
    code: NUTR_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
