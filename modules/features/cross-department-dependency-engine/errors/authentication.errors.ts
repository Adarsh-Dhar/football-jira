import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function authenticationRequired() {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.AUTHENTICATION_REQUIRED,
  });
}

export function invalidToken() {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.INVALID_TOKEN,
  });
}

export function expiredSession() {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.INVALID_TOKEN,
    message: "Session has expired",
  });
}
