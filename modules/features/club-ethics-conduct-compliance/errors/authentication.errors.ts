import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return ethicsError({
    code: ETHICS_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
