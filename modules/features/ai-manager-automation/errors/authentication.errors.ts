import { automError } from "./error-factory.ts";
import { AUTOM_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return automError({
    code: AUTOM_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return automError({
    code: AUTOM_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return automError({
    code: AUTOM_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
