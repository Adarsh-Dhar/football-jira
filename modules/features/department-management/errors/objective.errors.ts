import { deptError } from "./error-factory.ts";
import { DEPT_ERROR_CODES } from "./error-codes.ts";

export function objectiveNotFound(objectiveId: string) {
  return deptError({
    code: DEPT_ERROR_CODES.OBJECTIVE_NOT_FOUND,
    details: { objectiveId },
  });
}

export function invalidObjectiveTransition(
  details?: Record<string, unknown>,
) {
  return deptError({
    code: DEPT_ERROR_CODES.OBJECTIVE_INVALID_TRANSITION,
    details,
  });
}

export function objectiveDepartmentArchived(
  departmentId: string,
) {
  return deptError({
    code: DEPT_ERROR_CODES.OBJECTIVE_DEPARTMENT_ARCHIVED,
    details: { departmentId },
  });
}
