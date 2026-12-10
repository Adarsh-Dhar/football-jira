import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function exemptionsNotFound(exemptionsId: string) {
  return discError({
    code: DISC_ERROR_CODES.EXEMPTIONS_NOT_FOUND,
    details: { exemptionsId },
  });
}

export function exemptionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.EXEMPTIONS_INVALID_TRANSITION,
    details,
  });
}
