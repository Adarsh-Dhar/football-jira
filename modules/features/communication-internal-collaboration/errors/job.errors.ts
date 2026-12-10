import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function jobNotRegistered(jobId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.JOB_NOT_REGISTERED,
    details: { jobId },
  });
}

export function jobInvalidPayload(jobId: string, details?: unknown) {
  return commsError({
    code: COMMS_ERROR_CODES.JOB_INVALID_PAYLOAD,
    details: { jobId, ...(details as object) },
  });
}

export function jobExecutionFailed(jobId: string, cause?: unknown) {
  return commsError({
    code: COMMS_ERROR_CODES.JOB_EXECUTION_FAILED,
    details: { jobId },
    cause,
  });
}

export function jobRetryLimitExceeded(jobId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED,
    details: { jobId },
  });
}
