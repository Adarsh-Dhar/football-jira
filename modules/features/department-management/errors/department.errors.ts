import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function departmentNotFound(departmentId: string) {
  return deptError({
    code: DEPT_ERROR_CODES.DEPARTMENT_NOT_FOUND,
    details: { departmentId },
  });
}

export function departmentInvalidStatus(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.DEPARTMENT_INVALID_STATUS,
    details,
  });
}

export function departmentArchived(departmentId: string) {
  return deptError({
    code: DEPT_ERROR_CODES.DEPARTMENT_ARCHIVED,
    details: { departmentId },
  });
}

export function departmentHasActiveChildren(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.DEPARTMENT_HAS_ACTIVE_CHILDREN,
    details,
  });
}
