import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function shiftsNotFound(shiftsId: string) {
  return hrError({
    code: HR_ERROR_CODES.SHIFTS_NOT_FOUND,
    details: { shiftsId },
  });
}
