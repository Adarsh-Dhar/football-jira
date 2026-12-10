import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function accessDenied(
  message = "You do not have permission to perform this action",
) {
  return deptError({
    code: DEPT_ERROR_CODES.ACCESS_DENIED,
    message,
  });
}

export function restrictedResourceAccess(resource: string) {
  return deptError({
    code: DEPT_ERROR_CODES.ACCESS_DENIED,
    message: `Access to ${resource} is restricted`,
  });
}
