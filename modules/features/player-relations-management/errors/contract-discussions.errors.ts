import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function contractDiscussionsNotFound(contract_discussionsId: string) {
  return relError({
    code: REL_ERROR_CODES.CONTRACT_DISCUSSIONS_NOT_FOUND,
    details: { contract_discussionsId },
  });
}

export function contractDiscussionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.CONTRACT_DISCUSSIONS_INVALID_TRANSITION,
    details,
  });
}
