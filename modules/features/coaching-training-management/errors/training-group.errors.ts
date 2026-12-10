import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function trainingGroupNotFound(groupId: string) {
  return coachError({
    code: COACH_ERROR_CODES.TRAINING_GROUP_NOT_FOUND,
    details: { groupId },
  });
}

export function trainingGroupInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.TRAINING_GROUP_INVALID_STATUS,
    details,
  });
}
