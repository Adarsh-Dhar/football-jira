import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function careerDevelopmentNotFound(career_developmentId: string) {
  return welfError({
    code: WELF_ERROR_CODES.CAREER_DEVELOPMENT_NOT_FOUND,
    details: { career_developmentId },
  });
}

export function careerDevelopmentInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.CAREER_DEVELOPMENT_INVALID_TRANSITION,
    details,
  });
}
