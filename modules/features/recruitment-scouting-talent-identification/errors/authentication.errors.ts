import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return recruitError({
    code: RECRUIT_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return recruitError({
    code: RECRUIT_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return recruitError({
    code: RECRUIT_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
