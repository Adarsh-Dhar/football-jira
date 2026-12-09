import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function jobNotRegistered(jobName: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.JOB_NOT_REGISTERED,
    message: `Job is not registered: ${jobName}`,
    details: { jobName },
  });
}

export function jobInvalidPayload(
  jobName: string,
  details?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.JOB_INVALID_PAYLOAD,
    message: `Invalid payload for job: ${jobName}`,
    details: { jobName, ...(details as object) },
  });
}

export function jobExecutionFailed(
  jobName: string,
  cause?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.JOB_EXECUTION_FAILED,
    message: `Job execution failed: ${jobName}`,
    details: { jobName },
    cause,
  });
}

export function jobRetryLimitExceeded(
  jobName: string,
  attempts: number,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED,
    message: `Job retry limit exceeded: ${jobName}`,
    details: { jobName, attempts },
  });
}
