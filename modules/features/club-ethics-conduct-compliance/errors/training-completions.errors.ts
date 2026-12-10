import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function trainingCompletionsNotFound(training_completionsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.TRAINING_COMPLETIONS_NOT_FOUND,
    details: { training_completionsId },
  });
}
