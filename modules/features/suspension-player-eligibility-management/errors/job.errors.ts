import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function jobNotRegistered(jobId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.JOB_NOT_REGISTERED,
    details: { jobId },
  });
}

export function jobInvalidPayload(
  message: string,
  details?: unknown,
) {
  return eligError({
    code: ELIG_ERROR_CODES.JOB_INVALID_PAYLOAD,
    message,
    details,
  });
}

export function jobExecutionFailed(
  jobId: string,
  cause?: unknown,
) {
  return eligError({
    code: ELIG_ERROR_CODES.JOB_EXECUTION_FAILED,
    message: `Job execution failed: ${jobId}`,
    cause,
  });
}

export function jobRetryLimitExceeded(jobId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED,
    details: { jobId },
  });
}
