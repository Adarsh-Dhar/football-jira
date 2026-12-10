import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
