import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function feedbackNotFound(feedbackId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.FEEDBACK_NOT_FOUND,
    details: { feedbackId },
  });
}
