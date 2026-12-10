import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return perfError({
    code: PERF_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return perfError({
    code: PERF_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return perfError({
    code: PERF_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
