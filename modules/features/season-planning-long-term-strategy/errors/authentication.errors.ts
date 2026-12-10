import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return seasonError({
    code: SEASON_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return seasonError({
    code: SEASON_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return seasonError({
    code: SEASON_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
