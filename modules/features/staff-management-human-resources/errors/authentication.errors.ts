import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return hrError({
    code: HR_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return hrError({
    code: HR_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return hrError({
    code: HR_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
