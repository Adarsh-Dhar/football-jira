import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return welfError({
    code: WELF_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return welfError({
    code: WELF_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return welfError({
    code: WELF_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
