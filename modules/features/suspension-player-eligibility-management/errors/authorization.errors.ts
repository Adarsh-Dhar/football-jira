import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.ACCESS_DENIED,
    details,
  });
}

export function restrictedResourceAccess(
  resource: string,
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.ACCESS_DENIED,
    message: `Access to restricted resource denied: ${resource}`,
    details,
  });
}
