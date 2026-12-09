import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function safeguardingAccessDenied() {
  return academyError({
    code: ACADEMY_ERROR_CODES.SAFEGUARDING_ACCESS_DENIED,
  });
}

export function invalidSafeguardingCaseTransition(
  from: string,
  to: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.SAFEGUARDING_CASE_TRANSITION_INVALID,
    message: `Cannot transition safeguarding case from ${from} to ${to}`,
    details: { from, to },
  });
}
