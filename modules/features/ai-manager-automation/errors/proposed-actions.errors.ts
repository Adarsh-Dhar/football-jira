import { automError } from "./error-factory.ts";
import { AUTOM_ERROR_CODES } from "./error-codes.ts";

export function proposedActionsNotFound(proposed_actionsId: string) {
  return automError({
    code: AUTOM_ERROR_CODES.PROPOSED_ACTIONS_NOT_FOUND,
    details: { proposed_actionsId },
  });
}

export function proposedActionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return automError({
    code: AUTOM_ERROR_CODES.PROPOSED_ACTIONS_INVALID_TRANSITION,
    details,
  });
}
