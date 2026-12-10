import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function suspensionMatchNotFound(matchId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.SUSPENSION_MATCH_NOT_FOUND,
    details: { matchId },
  });
}

export function suspensionMatchAlreadyServed(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.SUSPENSION_MATCH_ALREADY_SERVED,
    details,
  });
}
