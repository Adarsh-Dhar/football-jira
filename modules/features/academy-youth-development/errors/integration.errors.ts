import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function integrationUnavailable(
  provider: string,
  cause?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.INTEGRATION_UNAVAILABLE,
    message: `${provider} integration is unavailable`,
    details: { provider },
    cause,
  });
}

export function integrationRejected(
  provider: string,
  details?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.INTEGRATION_REJECTED,
    message: `${provider} rejected the request`,
    details: { provider, ...(details as object) },
  });
}

export function integrationTokenFailure(
  provider: string,
  cause?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.INTEGRATION_TOKEN_FAILURE,
    message: `${provider} authentication failed`,
    details: { provider },
    cause,
  });
}

export function webhookValidationFailed(
  provider: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.WEBHOOK_VALIDATION_FAILED,
    message: `${provider} webhook signature validation failed`,
    details: { provider },
  });
}
