import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function changeEventNotFound(changeEventId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.CHANGE_EVENT_NOT_FOUND,
    details: { changeEventId },
  });
}

export function changeEventInvalidStatus(
  from: string,
  to: string,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.CHANGE_EVENT_INVALID_STATUS,
    message: `Cannot transition change event from ${from} to ${to}`,
    details: { from, to },
  });
}
