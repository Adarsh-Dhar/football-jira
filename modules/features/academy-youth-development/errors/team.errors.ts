import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function teamNotFound(teamId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TEAM_NOT_FOUND,
    details: { teamId },
  });
}

export function invalidTeamRoster(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TEAM_INVALID_ROSTER,
    details,
  });
}

export function conflictingTeamAssignment(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TEAM_ASSIGNMENT_CONFLICT,
    details,
  });
}
