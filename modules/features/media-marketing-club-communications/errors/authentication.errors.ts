import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return mktgError({
    code: MKTG_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return mktgError({
    code: MKTG_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return mktgError({
    code: MKTG_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
