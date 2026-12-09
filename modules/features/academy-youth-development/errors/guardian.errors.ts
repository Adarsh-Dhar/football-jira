import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function guardianNotFound(guardianId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.GUARDIAN_NOT_FOUND,
    details: { guardianId },
  });
}

export function inactiveGuardianRelationship(
  playerId: string,
  guardianId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.GUARDIAN_RELATIONSHIP_INVALID,
    message: "Guardian relationship is not active",
    details: { playerId, guardianId },
  });
}

export function invalidGuardianAssignment(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.GUARDIAN_RELATIONSHIP_INVALID,
    details,
  });
}
