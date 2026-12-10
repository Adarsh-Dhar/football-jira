import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return discError({
    code: DISC_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return discError({
    code: DISC_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
