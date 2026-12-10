import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function briefingNotFound(briefingId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.BRIEFING_NOT_FOUND,
    details: { briefingId },
  });
}

export function invalidBriefingTransition(
  from: string,
  to: string = from,
) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.BRIEFING_INVALID_TRANSITION,
    message: `Cannot transition briefing from '${from}' to '${to}'`,
    details: { from, to },
  });
}
