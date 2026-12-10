import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function feedbackNotFound(feedbackId: string) {
  return hrError({
    code: HR_ERROR_CODES.FEEDBACK_NOT_FOUND,
    details: { feedbackId },
  });
}
