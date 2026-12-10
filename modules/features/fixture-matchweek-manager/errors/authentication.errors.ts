import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
