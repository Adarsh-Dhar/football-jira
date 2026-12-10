import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return eligError({
    code: ELIG_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return eligError({
    code: ELIG_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return invalidToken();
}
