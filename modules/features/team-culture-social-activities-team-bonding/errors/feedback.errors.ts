import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function feedbackNotFound(feedbackId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.FEEDBACK_NOT_FOUND,
    details: { feedbackId },
  });
}
