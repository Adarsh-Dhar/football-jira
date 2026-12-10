import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function responsibilityNotFound(
  responsibilityId: string,
) {
  return deptError({
    code: DEPT_ERROR_CODES.RESPONSIBILITY_NOT_FOUND,
    details: { responsibilityId },
  });
}

export function responsibilityDepartmentArchived(
  departmentId: string,
) {
  return deptError({
    code: DEPT_ERROR_CODES.RESPONSIBILITY_DEPARTMENT_ARCHIVED,
    details: { departmentId },
  });
}
