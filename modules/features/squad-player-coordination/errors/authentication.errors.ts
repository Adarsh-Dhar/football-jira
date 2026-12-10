import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return squadError({
    code: SQUAD_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return squadError({
    code: SQUAD_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return squadError({
    code: SQUAD_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
