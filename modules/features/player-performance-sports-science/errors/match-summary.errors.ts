import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function matchSummaryNotFound(matchSummaryId: string) {
  return perfError({
    code: PERF_ERROR_CODES.MATCH_SUMMARY_NOT_FOUND,
    details: { matchSummaryId },
  });
}
