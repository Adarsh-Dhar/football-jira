import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function raciAssignmentsNotFound(raci_assignmentsId: string) {
  return govError({
    code: GOV_ERROR_CODES.RACI_ASSIGNMENTS_NOT_FOUND,
    details: { raci_assignmentsId },
  });
}
