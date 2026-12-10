import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function memberNotFound(memberId: string) {
  return deptError({
    code: DEPT_ERROR_CODES.MEMBER_NOT_FOUND,
    details: { memberId },
  });
}

export function duplicateActiveMembership(details?: {
  departmentId?: string;
  personId?: string;
}) {
  return deptError({
    code: DEPT_ERROR_CODES.MEMBER_ALREADY_EXISTS,
    details,
  });
}

export function memberInvalidStatus(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.MEMBER_INVALID_STATUS,
    details,
  });
}

export function memberDepartmentArchived(departmentId: string) {
  return deptError({
    code: DEPT_ERROR_CODES.MEMBER_DEPARTMENT_ARCHIVED,
    details: { departmentId },
  });
}
