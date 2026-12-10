import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return accomError({
    code: ACCOM_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return accomError({
    code: ACCOM_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return accomError({
    code: ACCOM_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
