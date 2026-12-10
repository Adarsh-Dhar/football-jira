import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function workPermitNotFound(workPermitId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.WORK_PERMIT_NOT_FOUND,
    details: { workPermitId },
  });
}

export function workPermitInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.WORK_PERMIT_INVALID_TRANSITION,
    details,
  });
}
