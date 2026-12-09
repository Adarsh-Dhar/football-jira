import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function trialNotFound(trialId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRIAL_NOT_FOUND,
    details: { trialId },
  });
}

export function duplicateTrialApplication(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRIAL_DUPLICATE_APPLICATION,
    details,
  });
}

export function trialMissingFeedback(trialId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRIAL_MISSING_FEEDBACK,
    details: { trialId },
  });
}
