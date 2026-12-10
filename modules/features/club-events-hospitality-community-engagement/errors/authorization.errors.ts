import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
