import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return medpError({
    code: MEDP_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return medpError({
    code: MEDP_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
