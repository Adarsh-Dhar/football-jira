import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return sopError({
    code: SOP_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return sopError({
    code: SOP_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return sopError({
    code: SOP_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
