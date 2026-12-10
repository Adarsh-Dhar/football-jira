import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return finError({
    code: FIN_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return finError({
    code: FIN_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return finError({
    code: FIN_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
