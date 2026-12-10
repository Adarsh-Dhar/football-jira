import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return medpError({
    code: MEDP_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return medpError({
    code: MEDP_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return medpError({
    code: MEDP_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
