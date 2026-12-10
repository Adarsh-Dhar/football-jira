import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function jobNotRegistered(jobId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.JOB_NOT_REGISTERED,
    details: { jobId },
  });
}

export function jobInvalidPayload(jobId: string, details?: unknown) {
  return seasonError({
    code: SEASON_ERROR_CODES.JOB_INVALID_PAYLOAD,
    details: { jobId, ...(details as object) },
  });
}

export function jobExecutionFailed(jobId: string, cause?: unknown) {
  return seasonError({
    code: SEASON_ERROR_CODES.JOB_EXECUTION_FAILED,
    details: { jobId },
    cause,
  });
}

export function jobRetryLimitExceeded(jobId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED,
    details: { jobId },
  });
}
