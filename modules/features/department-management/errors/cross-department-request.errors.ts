import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function crossDepartmentRequestNotFound(
  requestId: string,
) {
  return deptError({
    code: DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_NOT_FOUND,
    details: { requestId },
  });
}

export function invalidRequestTransition(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_INVALID_TRANSITION,
    details,
  });
}

export function sameDepartmentRequest() {
  return deptError({
    code: DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_SAME_DEPARTMENT,
  });
}

export function requestDepartmentUnavailable(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_DEPARTMENT_UNAVAILABLE,
    details,
  });
}
