import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function campaignsNotFound(campaignsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.CAMPAIGNS_NOT_FOUND,
    details: { campaignsId },
  });
}

export function campaignsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.CAMPAIGNS_INVALID_TRANSITION,
    details,
  });
}
