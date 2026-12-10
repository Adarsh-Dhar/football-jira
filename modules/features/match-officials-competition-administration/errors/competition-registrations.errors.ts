import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function competitionRegistrationsNotFound(competition_registrationsId: string) {
  return compError({
    code: COMP_ERROR_CODES.COMPETITION_REGISTRATIONS_NOT_FOUND,
    details: { competition_registrationsId },
  });
}

export function competitionRegistrationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.COMPETITION_REGISTRATIONS_INVALID_TRANSITION,
    details,
  });
}
