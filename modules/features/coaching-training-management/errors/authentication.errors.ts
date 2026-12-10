import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return coachError({
    code: COACH_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return coachError({
    code: COACH_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return coachError({
    code: COACH_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
