import { aiopsError } from "./error-factory.ts";
import { AIOPS_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return aiopsError({
    code: AIOPS_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return aiopsError({
    code: AIOPS_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return aiopsError({
    code: AIOPS_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
