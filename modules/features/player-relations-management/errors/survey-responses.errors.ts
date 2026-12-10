import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function surveyResponsesNotFound(survey_responsesId: string) {
  return relError({
    code: REL_ERROR_CODES.SURVEY_RESPONSES_NOT_FOUND,
    details: { survey_responsesId },
  });
}
