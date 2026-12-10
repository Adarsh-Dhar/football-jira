import { mediaError } from "./error-factory.ts";
import { MEDIA_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return mediaError({
    code: MEDIA_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return mediaError({
    code: MEDIA_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return mediaError({
    code: MEDIA_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
