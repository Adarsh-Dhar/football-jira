import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return mktgError({
    code: MKTG_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
