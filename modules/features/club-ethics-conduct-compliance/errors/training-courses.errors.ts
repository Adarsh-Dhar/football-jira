import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function trainingCoursesNotFound(training_coursesId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.TRAINING_COURSES_NOT_FOUND,
    details: { training_coursesId },
  });
}

export function trainingCoursesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.TRAINING_COURSES_INVALID_TRANSITION,
    details,
  });
}
