import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function oppositionAnalysisNotFound(analysisId: string) {
  return tactError({
    code: TACT_ERROR_CODES.OPPOSITION_ANALYSIS_NOT_FOUND,
    details: { analysisId },
  });
}
