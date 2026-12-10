import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function playerRoleNotFound(roleId: string) {
  return tactError({
    code: TACT_ERROR_CODES.PLAYER_ROLE_NOT_FOUND,
    details: { roleId },
  });
}

export function playerRoleDuplicate(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.PLAYER_ROLE_DUPLICATE,
    details,
  });
}

export function playerRolePlanNotEditable(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.PLAYER_ROLE_PLAN_NOT_EDITABLE,
    details,
  });
}
