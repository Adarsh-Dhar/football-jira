import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function registrationNotFound(
  registrationId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.REGISTRATION_NOT_FOUND,
    details: { registrationId },
  });
}

export function incompleteRegistration(
  missing: string[],
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.REGISTRATION_INCOMPLETE,
    message: `Registration is missing: ${missing.join(", ")}`,
    details: { missing },
  });
}

export function ineligiblePlayer(
  playerId: string,
  reason?: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.REGISTRATION_INELIGIBLE,
    message: reason
      ? `Player is not eligible for registration: ${reason}`
      : "Player is not eligible for registration",
    details: { playerId },
  });
}

export function invalidRegistrationRenewal(
  registrationId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.REGISTRATION_INVALID_RENEWAL,
    details: { registrationId },
  });
}
